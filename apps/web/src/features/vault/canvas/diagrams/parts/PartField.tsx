import { useState } from "react";
import { cn } from "../../../../../lib/cn.js";

interface PartFieldProps {
  label: string;
  placeholder?: string;
  value: string;
  className?: string;
  onSave: (value: string) => void;
}

// Words in the bar, saved with Enter or by leaving the field.
export function PartField({ label, placeholder, value, className, onSave }: PartFieldProps) {
  const [draft, setDraft] = useState(value);
  const [known, setKnown] = useState(value);
  if (value !== known) {
    setKnown(value);
    setDraft(value);
  }
  function save() {
    if (draft.trim() !== value) {
      onSave(draft.trim());
    }
  }
  return (
    <input
      aria-label={label}
      placeholder={placeholder}
      maxLength={200}
      value={draft}
      onChange={(event) => {
        setDraft(event.target.value);
      }}
      onBlur={save}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Enter") {
          event.currentTarget.blur();
        }
        if (event.key === "Escape") {
          setDraft(value);
        }
      }}
      className={cn(
        "h-9 w-28 rounded-md bg-transparent px-2.5 text-sm outline-none placeholder:text-text-muted hover:bg-border/40 focus-visible:bg-bg focus-visible:ring-2 focus-visible:ring-obsidian-500",
        className,
      )}
    />
  );
}
