import { Popover } from "radix-ui";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Calendar } from "../../../components/ui/Calendar.js";
import { todayIsoDate } from "../../../lib/iso-date.js";
import { dueLabel } from "../due-date.js";
import { VALUE_TRIGGER } from "./value-styles.js";

interface DateValueProps {
  value: string | undefined;
  label: string;
  onChange: (value: string | null) => void;
}

export function DateValue({ value, label, onChange }: DateValueProps) {
  const [open, setOpen] = useState(false);
  const today = todayIsoDate();
  function choose(next: string | null) {
    setOpen(false);
    onChange(next);
  }
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button type="button" aria-label={label} className={VALUE_TRIGGER}>
          {value && <span className="truncate">{dueLabel(value, today)}</span>}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="start"
          sideOffset={6}
          aria-label={`Pick ${label}`}
          className="z-50 w-72 space-y-3 rounded-xl border border-border bg-panel p-3 shadow-xl shadow-black/40"
        >
          <Calendar value={value ?? null} today={today} onSelect={choose} />
          <div className="flex justify-end border-t border-border pt-2">
            <Button
              variant="ghost"
              size="sm"
              disabled={!value}
              onClick={() => {
                choose(null);
              }}
            >
              Clear
            </Button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
