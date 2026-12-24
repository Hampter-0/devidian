import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Calendar } from "../../../components/ui/Calendar.js";
import { PopoverPanel } from "../../../components/ui/PopoverPanel.js";
import { parseIsoDate, todayIsoDate } from "../../../lib/iso-date.js";
import { daysAround } from "../daily-notes.js";
import { useVaultContext } from "../vault-context.js";

function longDate(day: string) {
  return parseIsoDate(day).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// From one daily note to another.
export function DayBar({ day }: { day: string }) {
  const { vault, openDay } = useVaultContext();
  const [open, setOpen] = useState(false);
  const { before, after } = daysAround(vault.notes, day);

  function go(to: string | undefined) {
    setOpen(false);
    if (to && to !== day) {
      void openDay(to);
    }
  }

  return (
    <nav aria-label="Daily notes" className="-ml-2 flex items-center gap-0.5 pt-1 text-text-muted">
      <Button
        variant="ghost"
        size="icon"
        className="size-7"
        aria-label="Previous daily note"
        title="Previous daily note"
        disabled={!before}
        onClick={() => {
          go(before);
        }}
      >
        <ChevronLeft />
      </Button>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <Button variant="ghost" size="sm" className="h-7 px-2" title="Go to another day">
            <CalendarDays />
            {longDate(day)}
          </Button>
        </Popover.Trigger>
        <PopoverPanel aria-label="Go to another day" className="w-70 p-4">
          <Calendar value={day} today={todayIsoDate()} onSelect={go} />
        </PopoverPanel>
      </Popover.Root>
      <Button
        variant="ghost"
        size="icon"
        className="size-7"
        aria-label="Next daily note"
        title="Next daily note"
        disabled={!after}
        onClick={() => {
          go(after);
        }}
      >
        <ChevronRight />
      </Button>
    </nav>
  );
}
