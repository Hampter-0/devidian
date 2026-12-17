import type { Field } from "@devidian/shared";
import { Check, Link2 } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { Input } from "../../../components/ui/Input.js";
import { cn } from "../../../lib/cn.js";
import { useChoices } from "./use-choices.js";
import { VALUE_POPOVER, VALUE_TRIGGER } from "./value-styles.js";

interface ReferenceValueProps {
  field: Field;
  value: string[];
  labels: Record<string, string>;
  label: string;
  onChange: (value: string[]) => void;
}

function toggled(value: string[], id: string) {
  if (value.includes(id)) {
    return value.filter((item) => item !== id);
  }
  return [...value, id];
}

// Links a task to other tasks, projects or teams, found by searching.
export function ReferenceValue({ field, value, labels, label, onChange }: ReferenceValueProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const choices = useChoices(field.config.source ?? "tasks", query, open);
  const names = value.map((id) => labels[id] ?? id);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button type="button" aria-label={label} className={VALUE_TRIGGER}>
          {names.length > 0 && <Link2 className="size-3.5 shrink-0 text-text-muted" />}
          <span className="truncate">{names.join(", ")}</span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="start"
          sideOffset={6}
          aria-label={`Pick ${label}`}
          className={cn(VALUE_POPOVER, "w-72 space-y-1")}
        >
          <Input
            autoFocus
            aria-label={`Search ${field.name}`}
            value={query}
            placeholder="Search…"
            className="h-9"
            onChange={(event) => {
              setQuery(event.target.value);
            }}
          />
          <ul className="max-h-64 overflow-y-auto">
            {choices.map((choice) => (
              <li key={choice.id}>
                <button
                  type="button"
                  aria-pressed={value.includes(choice.id)}
                  onClick={() => {
                    onChange(toggled(value, choice.id));
                  }}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm hover:bg-border/70"
                >
                  <span className="flex-1 truncate">{choice.label}</span>
                  {value.includes(choice.id) && <Check className="size-4 text-text-muted" />}
                </button>
              </li>
            ))}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
