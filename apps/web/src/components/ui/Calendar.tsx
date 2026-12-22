import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { parseIsoDate, toIsoDate } from "../../lib/iso-date.js";
import { Button } from "./Button.js";
import { CalendarDay, type DayPlace } from "./CalendarDay.js";
import { ChoiceMenu } from "./ChoiceMenu.js";

interface CalendarProps {
  value: string | null;
  // The first day of a range that ends on the value.
  from?: string | null;
  // Opens on this day's month instead of the value's.
  near?: string | null;
  today: string;
  // Other days to point out, up to the last one shown.
  marksUntil?: (lastDay: string) => string[];
  onSelect: (isoDate: string) => void;
}

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
const MONTHS_AHEAD = 13;

function monthStart(isoDate: string) {
  const date = parseIsoDate(isoDate);
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function plusMonths(month: Date, months: number) {
  return new Date(month.getFullYear(), month.getMonth() + months, 1);
}

function monthName(month: Date) {
  return month.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

// Six full weeks from the Monday on or before the first, so the grid never jumps in height.
function daysShown(month: Date) {
  const before = (month.getDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, index) => {
    return new Date(month.getFullYear(), month.getMonth(), 1 - before + index);
  });
}

function placeOf(day: string, from: string | null, value: string | null, marks: Set<string>) {
  const range = from !== null && value !== null && from < value;
  const places: [boolean, DayPlace][] = [
    [range && day === from, "start"],
    [range && day === value, "end"],
    [range && day > from && day < value, "middle"],
    [day === (value ?? from), "single"],
    [marks.has(day), "marked"],
  ];
  return places.find(([applies]) => applies)?.[1] ?? "none";
}

export function Calendar({ value, from = null, near, today, marksUntil, onSelect }: CalendarProps) {
  const [month, setMonth] = useState(() => monthStart(near ?? value ?? from ?? today));
  const days = daysShown(month);
  const marks = new Set(marksUntil?.(toIsoDate(days[41] ?? month)));
  const months = Array.from({ length: MONTHS_AHEAD }, (_, ahead) => plusMonths(month, ahead));

  function move(by: number) {
    setMonth(plusMonths(month, by));
  }

  return (
    <div>
      <div className="mb-1 flex h-9 items-center justify-between">
        <Button
          variant="ghost"
          className="-ml-1 size-7 px-0"
          aria-label="Previous month"
          onClick={() => {
            move(-1);
          }}
        >
          <ChevronLeft />
        </Button>
        <ChoiceMenu
          label="Month"
          value={toIsoDate(month)}
          choices={months.map((date) => ({ value: toIsoDate(date), label: monthName(date) }))}
          align="center"
          quiet
          className="h-9 pr-1 pl-5 text-sm"
          onChange={(first) => {
            setMonth(monthStart(first));
          }}
        />
        <Button
          variant="ghost"
          className="-mr-1 size-7 px-0"
          aria-label="Next month"
          onClick={() => {
            move(1);
          }}
        >
          <ChevronRight />
        </Button>
      </div>
      <div aria-hidden className="mb-2 grid grid-cols-7 text-center">
        {WEEKDAYS.map((weekday, index) => (
          <span key={index} className="text-xs font-medium text-text-muted">
            {weekday}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((date) => {
          const day = toIsoDate(date);
          return (
            <CalendarDay
              key={day}
              day={day}
              place={placeOf(day, from, value, marks)}
              outside={date.getMonth() !== month.getMonth()}
              today={day === today}
              onSelect={onSelect}
            />
          );
        })}
      </div>
    </div>
  );
}
