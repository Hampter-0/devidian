import type { Label } from "@devidian/shared";
import { ChevronDown, Tag } from "lucide-react";
import { Popover } from "radix-ui";
import { Button } from "../../../components/ui/Button.js";
import { LabelRow } from "./LabelRow.js";
import { PEOPLE_POPOVER } from "./PeopleList.js";

interface LabelFilterMenuProps {
  labels: Label[];
  picked: string[];
  onChange: (labelIds: string[]) => void;
}

function buttonText(labels: Label[], picked: string[]) {
  const names = labels.filter((label) => picked.includes(label.id)).map((label) => label.name);
  if (names.length === 0) {
    return "Labels";
  }
  if (names.length === 1) {
    return names.join("");
  }
  return `${String(names.length)} labels`;
}

function toggled(picked: string[], id: string) {
  if (picked.includes(id)) {
    return picked.filter((item) => item !== id);
  }
  return [...picked, id];
}

// Shows the tasks that have any of the picked labels.
export function LabelFilterMenu({ labels, picked, onChange }: LabelFilterMenuProps) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button variant="ghost" aria-label="Filter by label">
          <Tag />
          {buttonText(labels, picked)}
          <ChevronDown />
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content side="bottom" align="end" sideOffset={6} className={PEOPLE_POPOVER}>
          {labels.map((label) => (
            <LabelRow
              key={label.id}
              label={label}
              picked={picked.includes(label.id)}
              onToggle={() => {
                onChange(toggled(picked, label.id));
              }}
            />
          ))}
          {picked.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onChange([]);
              }}
              className="mt-1 w-full cursor-pointer rounded-md border-t border-border px-2.5 py-2 text-left text-sm text-text-muted hover:bg-border/70 hover:text-text"
            >
              Clear filter
            </button>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
