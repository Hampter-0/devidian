import { CalendarDays } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Calendar } from "../../../components/ui/Calendar.js";
import { PopoverPanel } from "../../../components/ui/PopoverPanel.js";
import { plainDate } from "../../../lib/due-date.js";
import { todayIsoDate } from "../../../lib/iso-date.js";

interface SprintDateFieldProps {
  label: string;
  value: string;
  // The first day of the sprint, to show the whole range.
  from?: string;
  onChange: (day: string) => void;
}

export function SprintDateField({ label, value, from, onChange }: SprintDateFieldProps) {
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
