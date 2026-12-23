import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vitest";
import { RICH_TEXT } from "./extensions.js";
import { toMarkdown } from "./markdown.js";

let editor: Editor;

// Goes by the letter, as the editor looks at what was typed after each one.
function type(text: string) {
  editor = new Editor({ extensions: RICH_TEXT });
  for (const letter of text) {
    const { from, to } = editor.state.selection;
    const taken = editor.view.someProp("handleTextInput", (handle) =>
      handle(editor.view, from, to, letter, () => editor.state.tr.insertText(letter, from, to)),
    );
    if (!taken) {
      editor.view.dispatch(editor.state.tr.insertText(letter, from, to));
    }
  }
  return toMarkdown(editor.getJSON());
}

afterEach(() => {
  editor.destroy();
});

describe("typing a checklist", () => {
  it.each([
    ["[ ] Hay", "- [ ] Hay"],
    ["- [ ] Hay", "- [ ] Hay"],
    ["- [x] Hay", "- [x] Hay"],
    ["- [] Hay", "- [ ] Hay"],
  ])("turns %j into %j", (typed, markdown) => {
    expect(type(typed)).toBe(markdown);
  });

  it("leaves brackets further on alone", () => {
    const text = type("- Hay [ ] seeds");
    expect(editor.getJSON().content[0]?.type).toBe("bulletList");
    expect(text).toContain("Hay");
  });
});
