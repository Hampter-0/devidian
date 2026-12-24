import { SlidersHorizontal } from "lucide-react";
import { Popover } from "radix-ui";
import { Button } from "../../../components/ui/Button.js";
import { Checkbox } from "../../../components/ui/Checkbox.js";
import { PopoverPanel } from "../../../components/ui/PopoverPanel.js";
import type { GraphOptions } from "./graph-model.js";

interface GraphSettingsProps {
  options: GraphOptions;
  // Around one note everything has a link.
  around: boolean;
  onChange: (change: Partial<GraphOptions>) => void;
}

const CHOICES: { key: keyof GraphOptions; label: string }[] = [
  { key: "tags", label: "Tags" },
  { key: "missing", label: "Notes that aren't made yet" },
  { key: "loose", label: "Notes without links" },
];

export function GraphSettings({ options, around, onChange }: GraphSettingsProps) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label="What to show"
          title="What to show"
        >
          <SlidersHorizontal />
        </Button>
      </Popover.Trigger>
      <PopoverPanel aria-label="What to show" align="end" className="space-y-3 p-4">
        {CHOICES.filter(({ key }) => !around || key !== "loose").map(({ key, label }) => (
          <Checkbox
            key={key}
            label={label}
            checked={options[key]}
            onChange={(event) => {
              onChange({ [key]: event.target.checked });
            }}
          />
        ))}
      </PopoverPanel>
    </Popover.Root>
  );
}
