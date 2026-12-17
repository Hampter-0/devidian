import { Check } from "lucide-react";
import { Popover } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "../../lib/cn.js";
import { useQuietFocusReturn } from "./use-quiet-focus-return.js";

export interface ChecklistOption {
  value: string;
  label: string;
  icon?: ReactNode;
}

interface ChecklistPopoverProps {
  label: string;
  trigger: ReactNode;
  options: ChecklistOption[];
  picked: string[];
  onChange: (picked: string[]) => void;
}

function toggled(picked: string[], value: string) {
  if (picked.includes(value)) {
    return picked.filter((item) => item !== value);
  }
  return [...picked, value];
}

// A list to tick several options in; it stays open while you tick them.
export function ChecklistPopover({
  label,
  trigger,
  options,
  picked,
  onChange,
}: ChecklistPopoverProps) {
  const quiet = useQuietFocusReturn();
  return (
    <Popover.Root>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          {...quiet}
          aria-label={label}
          side="bottom"
          align="start"
          sideOffset={6}
          className="z-50 max-h-80 w-60 overflow-y-auto rounded-lg border border-border bg-panel-raised p-1 shadow-xl shadow-black/40"
        >
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={picked.includes(option.value)}
              onClick={() => {
                onChange(toggled(picked, option.value));
              }}
              className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm hover:bg-border/70 [&_svg]:size-4 [&_svg]:shrink-0"
            >
              {option.icon}
              <span className="min-w-0 flex-1 truncate">{option.label}</span>
              <Check
                className={cn("text-obsidian-400", !picked.includes(option.value) && "invisible")}
              />
            </button>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
