import { useState } from "react";
import { Input } from "../../../../components/ui/Input.js";

interface TitleFieldProps {
  title: string;
  onSave: (title: string | undefined) => void;
}

export function TitleField({ title, onSave }: TitleFieldProps) {
  const [draft, setDraft] = useState(title);
  function save() {
    if (draft.trim() !== title) {
      onSave(draft.trim() || undefined);
    }
  }
  return (
    <Input
      autoFocus
      aria-label="Title of the diagram"
      placeholder="Title"
      maxLength={200}
      value={draft}
      onChange={(event) => {
        setDraft(event.target.value);
      }}
      onBlur={save}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Enter") {
          save();
        }
      }}
    />
  );
}
