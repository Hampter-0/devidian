import { fileType } from "@devidian/shared";
import { mergeAttributes, Node } from "@tiptap/core";
import { fileIdOf } from "../../../lib/file-links.js";
import { isSafeHref } from "./links.js";

// An image in the text, or a card for a file of another kind. Only files of our own show; one from elsewhere would tell its owner who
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
    {
      tag: "span[data-file]",
      getAttrs: (file) => ({ src: file.getAttribute("data-file"), alt: file.textContent }),
    },
  ],
  renderHTML: ({ node, HTMLAttributes }) => {
    const { src, alt } = node.attrs as { src: string; alt: string };
    if (fileIdOf(src) && fileType(alt).kind !== "image") {
      const { label } = fileType(alt);
      return ["span", { "data-file": src, "data-label": label, title: "Click to open" }, alt];
    }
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
