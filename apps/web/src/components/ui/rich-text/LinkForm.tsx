import type { Editor } from "@tiptap/react";
import { useState } from "react";
import { Button } from "../Button.js";
import { Input } from "../Input.js";
import { toHref } from "./links.js";

function selectedText(editor: Editor) {
  const { from, to } = editor.state.selection;
  return editor.state.doc.textBetween(from, to, " ");
}

function linkUnderCursor(editor: Editor) {
  const href: unknown = editor.getAttributes("link").href;
  if (typeof href === "string") {
    return href;
  }
  return "";
}

// Turns the selected words into a link, or puts a new one at the cursor.
export function LinkForm({ editor, onDone }: { editor: Editor; onDone: () => void }) {
  const [current] = useState(() => linkUnderCursor(editor));
  const [text, setText] = useState(() => {
    if (current) {
      editor.commands.extendMarkRange("link");
    }
    return selectedText(editor);
  });
  const [address, setAddress] = useState(current);
  const href = toHref(address);

  function save() {
    if (!href) {
      return;
    }
    const shown = text.trim() || address.trim();
    const chain = editor.chain().focus();
    if (shown === selectedText(editor)) {
      chain.setLink({ href }).run();
    }
    if (shown !== selectedText(editor)) {
      const link = { type: "link", attrs: { href } };
      chain
        .insertContent({ type: "text", text: shown, marks: [link] })
        .unsetMark("link")
        .run();
    }
    onDone();
  }

  return (
    <form
      aria-label="Link"
      className="space-y-2 p-3"
      onSubmit={(event) => {
        event.preventDefault();
        // The editor can be in a form of its own.
        event.stopPropagation();
        save();
      }}
    >
      <Input
        aria-label="Text"
        placeholder="Text"
        className="h-8"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
        }}
      />
      <Input
        aria-label="Address"
        placeholder="Paste a link"
        className="h-8"
        autoFocus
        value={address}
        onChange={(event) => {
          setAddress(event.target.value);
        }}
      />
      <div className="flex justify-end gap-2">
        {current && (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs"
            onClick={() => {
              editor.chain().focus().unsetLink().run();
              onDone();
            }}
          >
            Remove link
          </Button>
        )}
        <Button type="submit" size="sm" className="h-7 text-xs" disabled={!href}>
          Save
        </Button>
      </div>
    </form>
  );
}
