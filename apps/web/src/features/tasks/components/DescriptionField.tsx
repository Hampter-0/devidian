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
      rows={3}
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
      className="-mx-2 block min-h-20 w-[calc(100%+1rem)] resize-none rounded-lg border border-transparent bg-transparent px-2 pt-1 pb-2 text-sm leading-6 field-sizing-content outline-none placeholder:text-text-muted hover:border-border focus:border-obsidian-500"
    />
  );
}
