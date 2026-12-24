import { noteTarget, type NoteTarget } from "@devidian/shared";
import { InputRule, mergeAttributes, Node, PasteRule, type JSONContent } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { EmbedView } from "./EmbedView.js";

const TYPED = /!\[\[([^[\]\n]+)\]\]$/;
const PASTED = /!\[\[([^[\]\n]+)\]\]/g;
// With an address after it, it is an image that has brackets in its name.
const WRITTEN = /^!\[\[([^[\]\n]+)\]\](?![([:])/;

export function embedText(attrs: JSONContent["attrs"] = {}) {
  const { title, heading, words } = attrs as NoteTarget;
  let text = title;
  if (heading) {
    text += `#${heading}`;
  }
  // A bare | would end the cell of a table.
  if (words) {
    text += `\\|${words}`;
  }
  return `![[${text}]]`;
}

// What happens inside an embed isn't for the text around it, or a click would count twice.
function isInside({ target }: Event) {
  return target instanceof Element && target.closest("[data-embed-inside]") !== null;
}

// Another note, or a part of it, shown in the text: ![[Note]] or ![[Note#Heading]].
export const NoteEmbed = Node.create({
  name: "noteEmbed",
  group: "inline",
  inline: true,
  atom: true,
  draggable: true,
  addAttributes: () => ({
    title: { default: "" },
    heading: { default: "" },
    words: { default: "" },
  }),
  parseHTML: () => [
    {
      tag: "span[data-note-embed]",
      getAttrs: (embed) => ({ ...noteTarget(embed.getAttribute("data-note-embed") ?? "") }),
    },
  ],
  renderHTML: ({ node }) => {
    const text = embedText(node.attrs);
    return ["span", mergeAttributes({ "data-note-embed": text.slice(3, -2) }), text];
  },
  renderText: ({ node }) => embedText(node.attrs),
  addNodeView: () =>
    ReactNodeViewRenderer(EmbedView, { stopEvent: ({ event }) => isInside(event) }),
  addInputRules() {
    const { editor, type } = this;
    return [
      new InputRule({
        find: TYPED,
        handler: ({ state, range, match }) => {
          const target = noteTarget(match[1] ?? "");
          if (!editor.storage.noteNames.onOpen || !target.title) {
            return null;
          }
          state.tr.replaceWith(range.from, range.to, type.create({ ...target }));
          return undefined;
        },
      }),
    ];
  },
  addPasteRules() {
    const { editor, type } = this;
    return [
      new PasteRule({
        find: PASTED,
        handler: ({ state, range, match }) => {
          const target = noteTarget(match[1] ?? "");
          if (!editor.storage.noteNames.onOpen || !target.title) {
            return null;
          }
          state.tr.replaceWith(range.from, range.to, type.create({ ...target }));
          return undefined;
        },
      }),
    ];
  },
  markdownTokenName: "noteEmbed",
  markdownTokenizer: {
    name: "noteEmbed",
    level: "inline",
    start: (source) => source.indexOf("![["),
    tokenize: (source) => {
      const [raw, inside] = WRITTEN.exec(source) ?? [];
      if (!raw || !inside || !noteTarget(inside).title) {
        return undefined;
      }
      return { type: "noteEmbed", raw, text: inside };
    },
  },
  parseMarkdown: (token, helpers) =>
    helpers.createNode("noteEmbed", { ...noteTarget(token.text ?? "") }),
  renderMarkdown: ({ attrs }) => embedText(attrs),
});
