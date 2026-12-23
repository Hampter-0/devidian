import { mergeAttributes, Node } from "@tiptap/core";
import { fileIdOf } from "../../../lib/file-links.js";
import { isSafeHref } from "./links.js";

// An image in the text. Only files of our own show; one from elsewhere would tell its owner who
// reads the text, so that becomes a link.
export const TextImage = Node.create({
  name: "image",
  group: "inline",
  inline: true,
  atom: true,
  draggable: true,
  addAttributes: () => ({ src: { default: "" }, alt: { default: "" } }),
  parseHTML: () => [
    {
      tag: "img[src]",
      getAttrs: (image) => fileIdOf(image.getAttribute("src")) !== undefined && null,
    },
  ],
  renderHTML: ({ node, HTMLAttributes }) => {
    const { src, alt } = node.attrs as { src: string; alt: string };
    if (fileIdOf(src)) {
      return ["img", mergeAttributes(HTMLAttributes, { title: "Double-click to open" })];
    }
    if (!isSafeHref(src)) {
      return ["span", {}, alt];
    }
    return ["a", { href: src }, alt || src];
  },
  markdownTokenName: "image",
  parseMarkdown: (token, helpers) =>
    helpers.createNode("image", { src: String(token.href), alt: token.text ?? "" }),
  renderMarkdown: ({ attrs = {} }) => `![${String(attrs.alt)}](${String(attrs.src)})`,
});
