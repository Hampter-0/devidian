import { Popover } from "radix-ui";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Calendar } from "../../../components/ui/Calendar.js";
import { PopoverPanel } from "../../../components/ui/PopoverPanel.js";
import { TimeSelect } from "../../../components/ui/TimeSelect.js";
import { cn } from "../../../lib/cn.js";
import { todayIsoDate } from "../../../lib/iso-date.js";
import { momentLabel } from "../property-text.js";

interface PropertyDateProps {
  label: string;
  value: string | null;
  withTime: boolean;
  onChange: (value: string | null) => void;
}

export function PropertyDate({ label, value, withTime, onChange }: PropertyDateProps) {
  const [open, setOpen] = useState(false);
  const [day = "", time = "09:00"] = (value ?? "").split("T");

  function pickDay(next: string) {
    if (withTime) {
      onChange(`${next}T${time}`);
      return;
    }
    setOpen(false);
    onChange(next);
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={label}
          className={cn(
            "h-8 flex-1 cursor-pointer text-left text-sm",
            !value && "text-text-muted/70",
          )}
        >
          {(value && momentLabel(value)) ?? "Empty"}
        </button>
      </Popover.Trigger>
      <PopoverPanel aria-label={`Pick ${label}`} className="w-70">
        <div className="p-4">
          <Calendar value={day || null} today={todayIsoDate()} onSelect={pickDay} />
        </div>
        <div className="flex items-center justify-between border-t border-border px-4 py-2">
          {withTime && (
            <TimeSelect
              label="Time"
              value={time}
              disabled={!day}
              onChange={(next) => {
                onChange(`${day}T${next}`);
              }}
            />
          )}
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto"
            disabled={!value}
            onClick={() => {
              setOpen(false);
              onChange(null);
            }}
          >
            Clear
          </Button>
        </div>
      </PopoverPanel>
    </Popover.Root>
  );
}
