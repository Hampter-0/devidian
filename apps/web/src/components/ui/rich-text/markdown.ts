import type { JSONContent } from "@tiptap/core";
import { MarkdownManager } from "@tiptap/markdown";
import { RICH_TEXT } from "./extensions.js";
import { embedText } from "./note-embed.js";

// Rich text is stored as markdown, where a single line break stays one.
const manager = new MarkdownManager({ extensions: RICH_TEXT, markedOptions: { breaks: true } });

// HTML someone types is text, not markup; left to the parser it would disappear.
manager.instance.use({
  tokenizer: {
    html: () => undefined,
    tag: () => undefined,
  },
});

// The parser leaves an image that is a paragraph of its own without that paragraph.
function withParagraphs(node: JSONContent): JSONContent {
  if (!node.content || node.type === "paragraph" || node.type === "heading") {
    return node;
  }
  const content = node.content.map((child) => {
    if (child.type === "image") {
      return { type: "paragraph", content: [child] };
    }
    return withParagraphs(child);
  });
  return { ...node, content };
}

// In a text that can't show other notes, an embed is just what was typed.
function withoutEmbeds(node: JSONContent): JSONContent {
  if (node.type === "noteEmbed") {
    return { type: "text", text: embedText(node.attrs) };
  }
  if (!node.content) {
    return node;
  }
  return { ...node, content: node.content.map(withoutEmbeds) };
}

export function parseMarkdown(markdown: string, { embeds = false } = {}): JSONContent {
  if (markdown.trim() === "") {
    return { type: "doc", content: [{ type: "paragraph" }] };
  }
  const content = withParagraphs(manager.parse(markdown));
  if (embeds) {
    return content;
  }
  return withoutEmbeds(content);
}

// Stands for a backslash until the text is written, as the writer would escape a real one.
const ESCAPE = "\uE000";
const LINE_START = /^(?:#{1,6}(?=\s|$)|[-+](?=\s|$)|-{2,}|=+|\|)/;
const NUMBERED = /^(\d+)(?=[.)](?:\s|$))/;

function escapeText(text: string, startsLine: boolean) {
  const inline = text.replace(/=(?==)/g, `=${ESCAPE}`);
  if (!startsLine) {
    return inline;
  }
  return inline
    .replace(/^ +/, (spaces) => "\u00A0".repeat(spaces.length))
    .replace(LINE_START, `${ESCAPE}$&`)
    .replace(NUMBERED, `$1${ESCAPE}`);
}

// The writer leaves alone what only means something at the start of a line, such as "# " or "1. ".
function escaped(node: JSONContent): JSONContent {
  if (node.type === "codeBlock") {
    return node;
  }
  const content = node.content?.map((child, index, all) => {
    if (child.type !== "text") {
      return escaped(child);
    }
    if (child.marks?.some(({ type }) => type === "code")) {
      return child;
    }
    const startsLine = index === 0 || all[index - 1]?.type === "hardBreak";
    return { ...child, text: escapeText(child.text ?? "", startsLine) };
  });
  return { ...node, content };
}

// The writer escapes the brackets of a [[note]], which don't mean anything else unless a link's
// address follows. Code stays as it is.
const NOTE_LINK = /```[\s\S]*?```|`[^`\n]+`|\\\[\\\[([^[\]\n]+?)\\\]\\\](?![([:])/g;

function withNoteLinks(markdown: string) {
  return markdown.replace(NOTE_LINK, (found, inside: string | undefined) => {
    if (!inside) {
      return found;
    }
    return `[[${inside}]]`;
  });
}

export function toMarkdown(content: JSONContent) {
  const markdown = manager.serialize(escaped(content)).replaceAll(ESCAPE, "\\");
  return withNoteLinks(markdown).replace(/^\n+|\n+$/g, "");
}

// The words alone, without any markup.
export function plainText(node: JSONContent): string {
  if (node.type === "hardBreak") {
    return "\n";
  }
  const inner = (node.content ?? []).map(plainText).join("");
  if (node.type === "paragraph" || node.type === "heading" || node.type === "codeBlock") {
    return `${inner}\n`;
  }
  return (node.text ?? "") + inner;
}
