import { NOTE_TITLE_MAX } from "@devidian/shared";
import { useState } from "react";

interface FolderNameInputProps {
  name: string;
  onDone: (name: string) => void;
}

// Enter or leaving it keeps the name, Escape doesn't.
export function FolderNameInput({ name, onDone }: FolderNameInputProps) {
  const [value, setValue] = useState(name);
  return (
    <input
      autoFocus
      aria-label="Folder name"
      maxLength={NOTE_TITLE_MAX}
      value={value}
      onFocus={(event) => {
        event.target.select();
      }}
      onChange={(event) => {
        setValue(event.target.value);
      }}
      onBlur={() => {
        onDone(value);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          onDone(value);
        }
        if (event.key === "Escape") {
          onDone(name);
        }
      }}
      className="min-w-0 flex-1 rounded border border-obsidian-500 bg-transparent px-1 py-0.5 text-text outline-none"
    />
  );
}
