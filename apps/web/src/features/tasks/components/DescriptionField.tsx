import { TASK_DESCRIPTION_MAX } from "@devidian/shared";
import { useState } from "react";

interface DescriptionFieldProps {
  description: string;
  onSave: (description: string) => void;
}

export function DescriptionField({ description, onSave }: DescriptionFieldProps) {
  const [draft, setDraft] = useState(description);

  return (
    <textarea
      aria-label="Description"
      placeholder="What is this task about?"
      rows={6}
      maxLength={TASK_DESCRIPTION_MAX}
      value={draft}
      onChange={(event) => {
        setDraft(event.target.value);
      }}
      onBlur={() => {
        if (draft !== description) {
          onSave(draft);
        }
      }}
      className="w-full resize-y rounded-lg border border-transparent bg-transparent p-2 text-sm outline-none placeholder:text-text-muted hover:border-border focus:border-obsidian-500"
    />
  );
}
