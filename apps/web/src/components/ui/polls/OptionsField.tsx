import { POLL_OPTION_MAX, POLL_OPTIONS_MAX } from "@devidian/shared";
import { Plus, X } from "lucide-react";
import { useState } from "react";
import { Button } from "../Button.js";
import { Input } from "../Input.js";
import { newOption, type DraftOption } from "./poll-draft.js";

interface OptionsFieldProps {
  options: DraftOption[];
  onChange: (options: DraftOption[]) => void;
}

// What people can choose from, one line each.
export function OptionsField({ options, onChange }: OptionsFieldProps) {
  const [added, setAdded] = useState<string>();

  function add() {
    const option = newOption();
    setAdded(option.key);
    onChange([...options, option]);
  }

  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-medium">Options</legend>
      {options.map((option, index) => {
        const label = `Option ${String(index + 1)}`;
        return (
          <div key={option.key} className="flex items-center gap-1">
            <Input
              aria-label={label}
              placeholder={label}
              maxLength={POLL_OPTION_MAX}
              autoFocus={option.key === added}
              value={option.text}
              onChange={(event) => {
                onChange(options.with(index, { ...option, text: event.target.value }));
              }}
            />
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Remove ${label.toLowerCase()}`}
              onClick={() => {
                onChange(options.filter((one) => one !== option));
              }}
            >
              <X />
            </Button>
          </div>
        );
      })}
      {options.length < POLL_OPTIONS_MAX && (
        <Button variant="ghost" size="sm" onClick={add}>
          <Plus />
          Add option
        </Button>
      )}
    </fieldset>
  );
}
