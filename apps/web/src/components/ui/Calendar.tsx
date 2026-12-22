import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { cn } from "../../lib/cn.js";
import { parseIsoDate, toIsoDate } from "../../lib/iso-date.js";
import { Button } from "./Button.js";

interface CalendarProps {
  value: string | null;
  // The first day of a range that ends on the value.
  from?: string | null;
  // Opens on this day's month while nothing is picked.
  near?: string | null;
  today: string;
  onSelect: (isoDate: string) => void;
}

interface Month {
  year: number;
  month: number;
}

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function monthOf(isoDate: string): Month {
  const date = parseIsoDate(isoDate);
  return { year: date.getFullYear(), month: date.getMonth() };
}

// Six full weeks from the Monday on or before the first, so the grid never jumps in height.
function daysShown({ year, month }: Month) {
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - ((first.getDay() + 6) % 7));
  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return day;
  });
}

function dayClasses(day: Date, month: number, isoDate: string, props: CalendarProps) {
  return cn(
    "flex size-8 cursor-pointer items-center justify-center rounded-full text-sm tabular-nums hover:bg-border/70",
    day.getMonth() !== month && "text-text-muted/60",
    props.from &&
      props.value &&
      isoDate >= props.from &&
      isoDate < props.value &&
      "bg-obsidian-500/25",
    isoDate === props.today && "ring-1 ring-obsidian-500",
    isoDate === props.value && "bg-obsidian-500 text-white hover:bg-obsidian-500",
  );
}

export function Calendar(props: CalendarProps) {
  const [shown, setShown] = useState(() => monthOf(props.value ?? props.near ?? props.today));
  const title = new Date(shown.year, shown.month, 1).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });

  function move(months: number) {
    const next = new Date(shown.year, shown.month + months, 1);
    setShown({ year: next.getFullYear(), month: next.getMonth() });
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Previous month"
          onClick={() => {
            move(-1);
          }}
        >
          <ChevronLeft />
        </Button>
        <span className="text-sm font-medium">{title}</span>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Next month"
          onClick={() => {
            move(1);
          }}
        >
          <ChevronRight />
        </Button>
      </div>
      <div className="grid grid-cols-7 justify-items-center gap-y-1">
        {WEEKDAYS.map((weekday) => (
          <span key={weekday} aria-hidden className="py-1 text-xs text-text-muted">
            {weekday}
          </span>
        ))}
        {daysShown(shown).map((day) => {
          const isoDate = toIsoDate(day);
          return (
            <button
              key={isoDate}
              type="button"
              aria-label={day.toLocaleDateString("en-GB", { dateStyle: "long" })}
              aria-pressed={isoDate === props.value}
              className={dayClasses(day, shown.month, isoDate, props)}
              onClick={() => {
                props.onSelect(isoDate);
              }}
            >
              {day.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}
