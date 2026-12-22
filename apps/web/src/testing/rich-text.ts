import type { Editor } from "@tiptap/core";
import { act } from "@testing-library/react";
import { parseMarkdown } from "../components/ui/rich-text/markdown.js";

// jsdom has no layout, which the editor asks for when it scrolls or places a menu.
Element.prototype.scrollIntoView = () => undefined;
Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
Range.prototype.getBoundingClientRect = () => new DOMRect();
document.elementFromPoint = () => null;

function editorOf(box: HTMLElement) {
  return (box as HTMLElement & { editor: Editor }).editor;
}

// Adds a line of markdown to a rich text field, after what is there.
export function write(box: HTMLElement, text: string) {
  const editor = editorOf(box);
  const [line] = parseMarkdown(text).content ?? [];
  act(() => {
    box.focus();
    editor
      .chain()
      .setTextSelection(editor.state.doc.content.size)
      .insertContent(line?.content ?? [])
      .run();
  });
}

export function rewrite(box: HTMLElement, text: string) {
  act(() => {
    editorOf(box).commands.clearContent(true);
  });
  write(box, text);
}
