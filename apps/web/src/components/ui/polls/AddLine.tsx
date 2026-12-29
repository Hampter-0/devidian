import { POLL_OPTION_MAX } from "@devidian/shared";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "../Button.js";
import { Input } from "../Input.js";

interface AddLineProps {
  // What the button and the field are for.
  label: string;
  maxLength?: number;
  disabled?: boolean;
  // Resolves with whether it was saved.
  onAdd: (text: string) => Promise<boolean>;
}

// A button that turns into a field for one line.
export function AddLine({ label, maxLength = POLL_OPTION_MAX, disabled, onAdd }: AddLineProps) {
  const [text, setText] = useState<string>();
  if (text === undefined) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="px-1.5 text-xs"
        onClick={() => {
          setText("");
        }}
      >
        <Plus />
        {label}
      </Button>
    );
  }

  async function save(written: string) {
    if (written.trim() !== "" && (await onAdd(written.trim()))) {
      setText("");
    }
  }

  return (
    <form
      className="flex items-center gap-1"
      onSubmit={(event) => {
        event.preventDefault();
        void save(text);
      }}
    >
      <Input
        aria-label={label}
        placeholder={label}
        autoFocus
        maxLength={maxLength}
        value={text}
        className="h-8 px-2.5"
        onChange={(event) => {
          setText(event.target.value);
        }}
        onBlur={() => {
          if (text.trim() === "") {
            setText(undefined);
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            setText(undefined);
          }
        }}
      />
      <Button type="submit" size="sm" disabled={disabled === true || text.trim() === ""}>
        Add
      </Button>
    </form>
  );
}
