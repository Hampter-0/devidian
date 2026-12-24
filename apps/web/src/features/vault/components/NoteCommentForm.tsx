import { NOTE_COMMENT_MAX, type Person } from "@devidian/shared";
import { useState, type KeyboardEvent } from "react";
import { Button } from "../../../components/ui/Button.js";
import { RichTextField } from "../../../components/ui/rich-text/RichTextField.js";
import { useRichText } from "../../../components/ui/rich-text/use-rich-text.js";

interface NoteCommentFormProps {
  people: Person[];
  initial?: string;
  // Resolves with whether it was saved.
  onSave: (text: string) => Promise<boolean>;
  // For an existing comment.
  onDone?: () => void;
}

function labelsFor(editing: boolean) {
  if (editing) {
    return { field: "Edit comment", button: "Save" };
  }
  return { field: "Add a comment", button: "Comment" };
}

export function NoteCommentForm({ people, initial = "", onSave, onDone }: NoteCommentFormProps) {
  const labels = labelsFor(onDone !== undefined);
  const [busy, setBusy] = useState(false);
  const state = useRichText({
    label: labels.field,
    placeholder: "Add a comment or mention a teammate with @",
    initial,
    people,
    autoFocus: onDone !== undefined,
  });
  const tooLong = state.text.length > NOTE_COMMENT_MAX;
  const blocked = busy || tooLong || state.text.trim() === "";

  async function save() {
    if (blocked) {
      return;
    }
    setBusy(true);
    const saved = await onSave(state.text.trim());
    setBusy(false);
    if (saved) {
      state.editor.commands.clearContent(true);
      onDone?.();
    }
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      event.stopPropagation();
      void save();
    }
    if (event.key === "Escape") {
      onDone?.();
    }
  }

  return (
    <form
      className="rounded-xl border border-text-muted/30 bg-panel focus-within:border-text-muted"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <div onKeyDownCapture={handleKeyDown}>
        <RichTextField
          state={state}
          people={people}
          className="max-h-60 overflow-y-auto text-sm [&_.rich-text]:min-h-14 [&_.rich-text]:px-4 [&_.rich-text]:pt-3 [&_.rich-text]:pb-2"
        />
      </div>
      <div className="flex items-center justify-end gap-2 px-3 pb-3">
        {tooLong && <span className="text-xs text-danger">Too long</span>}
        {onDone && (
          <Button variant="secondary" size="sm" className="h-7 text-xs" onClick={onDone}>
            Cancel
          </Button>
        )}
        <Button type="submit" size="sm" className="h-7 text-xs" disabled={blocked}>
          {labels.button}
        </Button>
      </div>
    </form>
  );
}
