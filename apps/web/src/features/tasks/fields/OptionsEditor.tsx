import { ArrowUpDown, Plus, X } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { newOption, type OptionDraft } from "./field-draft.js";
import { OptionColor } from "./OptionColor.js";

interface OptionsEditorProps {
  options: OptionDraft[];
  onChange: (options: OptionDraft[]) => void;
}

export function OptionsEditor({ options, onChange }: OptionsEditorProps) {
  function change(key: string, changes: Partial<OptionDraft>) {
    onChange(
      options.map((option) => {
        if (option.key !== key) {
          return option;
        }
        return { ...option, ...changes };
      }),
    );
  }

  function sortByName() {
    onChange([...options].sort((a, b) => a.name.localeCompare(b.name)));
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">
          Options <span className="text-danger">*</span>
        </span>
        <Button variant="ghost" size="icon" aria-label="Sort options A to Z" onClick={sortByName}>
          <ArrowUpDown />
        </Button>
      </div>
      <ul className="space-y-0.5">
        {options.map((option, index) => (
          <li
            key={option.key}
            className="group flex items-center gap-1 rounded-md hover:bg-panel-raised"
          >
            <OptionColor
              color={option.color}
              name={option.name}
              onChange={(color) => {
                change(option.key, { color });
              }}
            />
            <input
              aria-label={`Option ${String(index + 1)}`}
              value={option.name}
              placeholder="Type an option name"
              className="h-9 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-text-muted/70"
              onChange={(event) => {
                change(option.key, { name: event.target.value });
              }}
            />
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Remove option ${String(index + 1)}`}
              onClick={() => {
                onChange(options.filter((item) => item.key !== option.key));
              }}
            >
              <X />
            </Button>
          </li>
        ))}
      </ul>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          onChange([...options, newOption(options.length)]);
        }}
      >
        <Plus className="size-4" />
        Add an option
      </Button>
    </div>
  );
}
