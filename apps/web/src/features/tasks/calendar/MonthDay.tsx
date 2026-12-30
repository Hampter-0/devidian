import { cn } from "../../../lib/cn.js";
import { AddOnDay } from "./AddOnDay.js";
import { useCalendarContext } from "./calendar-context.js";
import { dayLabel, monthOf } from "./calendar-days.js";

// One day's square, under the tasks of its week.
export function MonthDay({ day, month }: { day: string; month: string }) {
  const { today, drag, canAdd, startAdding } = useCalendarContext();
  const isToday = day === today;
  return (
    <div
      data-day={day}
      onClick={() => {
        if (canAdd) {
          startAdding(day);
        }
      }}
      className={cn(
        "group/day @container relative border-r border-b border-border p-1.5 last:border-r-0",
        drag.lands(day) && "bg-obsidian-500/15",
      )}
    >
      <span
        aria-current={isToday && "date"}
        className={cn(
          "inline-flex h-7 min-w-7 items-center rounded-md px-1.5 text-sm font-semibold whitespace-nowrap tabular-nums",
          monthOf(day) !== month && "font-medium text-text-muted",
          day < today && "font-medium text-text-muted/70",
          isToday && "justify-center bg-obsidian-500 text-on-accent",
        )}
      >
        <span className="@min-[8rem]:hidden">{dayLabel(day, "short")}</span>
        <span className="hidden @min-[8rem]:inline">{dayLabel(day, "long")}</span>
      </span>
      {canAdd && (
        <AddOnDay
          day={day}
          className={cn(
            "absolute right-1.5 bottom-1",
            !isToday && "opacity-0 group-hover/day:opacity-100 focus-visible:opacity-100",
          )}
        />
      )}
    </div>
  );
}
