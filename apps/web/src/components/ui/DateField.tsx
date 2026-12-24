import { CalendarDays } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { Button } from "./Button.js";
import { Calendar } from "./Calendar.js";
import { PopoverPanel } from "./PopoverPanel.js";
import { plainDate } from "../../lib/due-date.js";
import { todayIsoDate } from "../../lib/iso-date.js";

interface DateFieldProps {
  label: string;
  value: string;
  // The first day of a range that ends here, to show all of it.
  from?: string;
  onChange: (day: string) => void;
}

export function DateField({ label, value, from, onChange }: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const today = todayIsoDate();
  const shown = plainDate(value, today);
  return (
    <div className="flex-1 space-y-2">
      <span className="block text-sm font-medium">{label}</span>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <Button
            variant="secondary"
            aria-label={`${label}: ${shown}`}
            className="h-11 w-full justify-start font-normal"
          >
            <CalendarDays className="text-text-muted" />
            {shown}
          </Button>
        </Popover.Trigger>
        <PopoverPanel
          aria-label={`Pick ${label.toLowerCase()}`}
          align="start"
          className="z-50 w-70 p-4"
        >
          <Calendar
            value={value}
            from={from}
            today={today}
            onSelect={(day) => {
              setOpen(false);
              onChange(day);
            }}
          />
        </PopoverPanel>
      </Popover.Root>
    </div>
  );
}
