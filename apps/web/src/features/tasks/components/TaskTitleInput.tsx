import { useState, type KeyboardEvent } from "react";
import { cn } from "../../../lib/cn.js";

interface TaskTitleInputProps {
  title: string;
  completed: boolean;
  onRename: (title: string) => void;
  className?: string;
  label?: string;
  autoFocus?: boolean;
}

// Saves on Enter or when you click away; an empty name puts the old one back.
export function TaskTitleInput({
  title,
  completed,
  onRename,
  className,
  label = "Task name",
  autoFocus = false,
}: TaskTitleInputProps) {
  const [draft, setDraft] = useState(title);
  const [seen, setSeen] = useState(title);
  if (seen !== title) {
    setSeen(title);
    // Someone else renamed it; what you are typing here stays.
    if (draft === seen) {
      setDraft(title);
    }
  }

  function save() {
    const trimmed = draft.trim();
    if (!trimmed || trimmed === title) {
      setDraft(title);
      return;
    }
    onRename(trimmed);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.currentTarget.blur();
    }
    if (event.key === "Escape") {
      setDraft(title);
      event.currentTarget.blur();
    }
  }

  return (
    <input
      aria-label={label}
      autoFocus={autoFocus}
      onFocus={(event) => {
        if (autoFocus) {
          event.currentTarget.select();
        }
      }}
      size={Math.max(draft.length, 1)}
      value={draft}
      onChange={(event) => {
        setDraft(event.target.value);
      }}
      onBlur={save}
      onKeyDown={handleKeyDown}
      className={cn(
        "field-sizing-content max-w-full min-w-8 text-ellipsis rounded border border-transparent bg-transparent px-1.5 py-0.5 text-sm outline-none hover:border-border focus:border-obsidian-500",
        completed && "text-text-muted",
        className,
      )}
    />
  );
}
