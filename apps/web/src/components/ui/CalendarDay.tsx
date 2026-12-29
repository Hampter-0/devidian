import { cn } from "../../lib/cn.js";
import { parseIsoDate } from "../../lib/iso-date.js";
import { isWeekend } from "../../lib/work-days.js";

export type DayPlace = "single" | "start" | "middle" | "end" | "marked" | "none";

interface CalendarDayProps {
  day: string;
  place: DayPlace;
  outside: boolean;
  today: boolean;
  onSelect: (day: string) => void;
}

// Half a day's circle, from the middle of the cell to its edge.
const FILLS: Record<DayPlace, string> = {
  none: "inset-y-0 left-[calc(50%-14px)] w-7 rounded-full group-hover/day:bg-border/70",
  single: "inset-y-0 left-[calc(50%-14px)] w-7 rounded-full bg-obsidian-500",
  marked: "inset-y-0 left-[calc(50%-14px)] w-7 rounded-full bg-obsidian-900",
  start: "inset-y-0 left-[calc(50%-14px)] right-0 rounded-l-full bg-obsidian-500",
  end: "inset-y-0 right-[calc(50%-14px)] -left-px rounded-r-full bg-obsidian-500",
  middle:
    "-left-px right-0 inset-y-0.5 bg-obsidian-500 group-[:nth-child(7n+1)]/day:rounded-l group-[:nth-child(7n)]/day:rounded-r",
};

export function CalendarDay({ day, place, outside, today, onSelect }: CalendarDayProps) {
  const date = parseIsoDate(day);
  const plain = place === "none";
  const picked = place === "single" || place === "end" || place === "start";
  const resting = isWeekend(day);
  return (
    <button
      type="button"
      aria-label={date.toLocaleDateString("en-GB", { dateStyle: "long" })}
      aria-pressed={picked}
      aria-current={today && "date"}
      onClick={() => {
        onSelect(day);
      }}
      className={cn(
        "group/day relative flex h-7 cursor-pointer items-center justify-center text-xs tabular-nums outline-none focus-visible:ring-1 focus-visible:ring-obsidian-500",
        (outside || resting) && plain && "text-text-muted",
        outside && plain && "text-text-muted/70",
        picked && "font-medium text-on-accent",
        today && "font-bold",
      )}
    >
      <span
        className={cn("absolute", FILLS[place], place === "middle" && resting && "bg-obsidian-900")}
      />
      <span className="relative">{date.getDate()}</span>
    </button>
  );
}
