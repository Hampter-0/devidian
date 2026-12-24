import { useState } from "react";

interface PropertyTextProps {
  label: string;
  value: string;
  numeric?: boolean;
  onChange: (value: string) => void;
}

// Saves when you leave it or press Enter.
export function PropertyText({ label, value, numeric = false, onChange }: PropertyTextProps) {
  const [draft, setDraft] = useState<string>();
  let mode: "decimal" | "text" = "text";
  if (numeric) {
    mode = "decimal";
  }
  function keep() {
    if (draft !== undefined && draft !== value) {
      onChange(draft);
    }
    setDraft(undefined);
  }
  return (
    <input
      aria-label={label}
      placeholder="Empty"
      inputMode={mode}
      maxLength={2000}
      value={draft ?? value}
      onChange={(event) => {
        setDraft(event.target.value);
      }}
      onBlur={keep}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.currentTarget.blur();
        }
        if (event.key === "Escape") {
          setDraft(undefined);
        }
      }}
      className="h-8 w-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-text-muted/70"
    />
  );
}
