import type { JSONContent } from "@tiptap/core";
import { parseMarkdown, plainText, toMarkdown } from "./markdown.js";

// The words of a heading as a link can hold them.
function headingName(node: JSONContent) {
  return plainText(node)
    .replace(/[[\]|#\\`\s]+/g, " ")
    .trim();
}

function blocksOf(markdown: string) {
  return parseMarkdown(markdown, { embeds: true }).content ?? [];
}

const levelOf = ({ attrs }: JSONContent) => Number(attrs?.level);

export function headingsIn(markdown: string) {
  const names = blocksOf(markdown)
    .filter(({ type }) => type === "heading")
    .map(headingName);
  return [...new Set(names)].filter(Boolean);
}

// A heading and what is under it, up to the next one that is as large; undefined when it isn't
// there.
export function partOf(markdown: string, heading: string) {
  const blocks = blocksOf(markdown);
  // [[Note#Large#Small]] names the headings on the way down.
  const name = heading.split("#").at(-1)?.trim().toLowerCase();
  const start = blocks.findIndex(
    (block) => block.type === "heading" && headingName(block).toLowerCase() === name,
  );
  const first = blocks[start];
  if (!first) {
    return undefined;
  }
  const rest = blocks.slice(start + 1);
  const end = rest.findIndex(
    (block) => block.type === "heading" && levelOf(block) <= levelOf(first),
  );
  if (end !== -1) {
    rest.length = end;
  }
  return toMarkdown({ type: "doc", content: [first, ...rest] });
}
