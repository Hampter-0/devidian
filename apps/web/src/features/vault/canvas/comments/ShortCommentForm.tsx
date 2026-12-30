import { NOTE_COMMENT_MAX, type Person } from "@devidian/shared";
import { ArrowUp } from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import { RichTextField } from "../../../../components/ui/rich-text/RichTextField.js";
import { useRichText } from "../../../../components/ui/rich-text/use-rich-text.js";
import { shortcutLabel } from "../../../../lib/shortcut-label.js";

interface ShortCommentFormProps {
  label: string;
  hint: string;
  people: Person[];
  autoFocus?: boolean;
  // Resolves with whether it was saved.
  onSave: (text: string) => Promise<boolean>;
}

// One field that grows with what is written, with a round button to send it.
export function ShortCommentForm(props: ShortCommentFormProps) {
  const { label, hint, people, autoFocus = false, onSave } = props;
  const [busy, setBusy] = useState(false);
  const state = useRichText({
    label,
    placeholder: hint,
    initial: "",
    people,
    autoFocus,
  });
  const text = state.text.trim();
  const tooLong = state.text.length > NOTE_COMMENT_MAX;
  const blocked = busy || tooLong || text === "";

  async function send() {
    if (blocked) {
      return;
    }
    setBusy(true);
    const saved = await onSave(text);
    setBusy(false);
    // Sending may have closed what this is in.
    if (saved && !state.editor.isDestroyed) {
      state.editor.commands.clearContent(true);
    }
  }

  function handleKey(event: KeyboardEvent) {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      event.stopPropagation();
      void send();
    }
  }

  return (
    <form
      className="flex min-w-0 flex-1 items-end gap-1 rounded-lg border border-text-muted/30 bg-bg focus-within:border-obsidian-500"
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <div className="min-w-0 flex-1" onKeyDownCapture={handleKey}>
        <RichTextField
          state={state}
          people={people}
          className="max-h-60 overflow-y-auto text-sm [&_.rich-text]:px-3 [&_.rich-text]:py-2"
        />
        {tooLong && <p className="px-3 pb-2 text-xs text-danger">Too long</p>}
      </div>
      <button
        type="submit"
        aria-label={`Send ${label.toLowerCase()}`}
        title={`Send (${shortcutLabel("Enter")})`}
        disabled={blocked}
        className="m-1.5 grid size-6 shrink-0 cursor-pointer place-items-center rounded-full bg-obsidian-500 text-on-accent disabled:cursor-default disabled:bg-border disabled:text-text-muted"
      >
        <ArrowUp className="size-3.5" />
      </button>
    </form>
  );
}
