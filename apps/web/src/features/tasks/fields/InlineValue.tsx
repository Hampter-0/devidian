import { useState } from "react";
import { cn } from "../../../lib/cn.js";

interface InlineValueProps {
  // What shows while not editing, such as a formatted number.
  shown: string;
  // What editing starts with.
  initial: string;
  label: string;
  numeric?: boolean;
  onSave: (text: string) => void;
}

function inputModeOf(numeric: boolean) {
  if (numeric) {
    return "decimal";
  }
  return undefined;
}

// Text or a number typed straight into the cell; Enter or leaving it saves, Escape doesn't.
export function InlineValue({ shown, initial, label, numeric = false, onSave }: InlineValueProps) {
  const [draft, setDraft] = useState<string | undefined>(undefined);
  function save() {
    if (draft !== undefined && draft !== initial) {
      onSave(draft);
    }
    setDraft(undefined);
  }
  return (
    <input
      aria-label={label}
      inputMode={inputModeOf(numeric)}
      value={draft ?? shown}
      onFocus={() => {
        setDraft(initial);
      }}
      onChange={(event) => {
        setDraft(event.target.value);
      }}
      onBlur={save}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.currentTarget.blur();
        }
        if (event.key === "Escape") {
          setDraft(initial);
          event.stopPropagation();
        }
      }}
      className={cn(
        "h-8 w-full min-w-0 rounded-md bg-transparent px-1.5 text-sm outline-none hover:bg-panel-raised focus:bg-panel-raised focus:ring-1 focus:ring-obsidian-500",
        numeric && "text-right",
      )}
    />
  );
}
