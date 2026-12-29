import { cn } from "../../../lib/cn.js";
import { parseIsoDate } from "../../../lib/iso-date.js";
import { useCalendarContext } from "./calendar-context.js";
import { isMultiDay, spanOf } from "./calendar-dates.js";
import { daysOfWeek, WEEKDAYS } from "./calendar-days.js";
import { placeInWeek } from "./week-layout.js";
import { WeekColumn } from "./WeekColumn.js";
import { WeekTasks } from "./WeekTasks.js";

// One week: tasks of several days as bars on top, the rest in a column per day.
export function WeekGrid({ monday }: { monday: string }) {
  const { tasks, weekends, spans, today, drag } = useCalendarContext();
  const days = daysOfWeek(monday, weekends);
  const columns = { gridTemplateColumns: `repeat(${String(days.length)}, minmax(0, 1fr))` };
  const isBar = (task: (typeof tasks)[number]) => spans && isMultiDay(task);
  const bars = placeInWeek(tasks.filter(isBar), days);
  const loose = tasks
    .filter((task) => !isBar(task))
    .sort((a, b) => (a.dueTime ?? "").localeCompare(b.dueTime ?? ""));
  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-auto">
      <div className="flex min-h-full min-w-[32rem] flex-col" {...drag.dropOn(days)}>
        <div className="sticky top-0 z-30 grid border-b border-border bg-bg" style={columns}>
          {days.map((day, index) => (
            <div key={day} className="border-r border-border px-3 py-2 last:border-r-0">
              <p className="text-xs text-text-muted">{WEEKDAYS[index]}</p>
              <p
                aria-current={day === today && "date"}
                className={cn(
                  "-ml-1.5 inline-flex h-8 min-w-8 items-center rounded-md px-1.5 text-lg font-medium tabular-nums",
                  day === today && "justify-center bg-obsidian-500 text-on-accent",
                )}
              >
                {parseIsoDate(day).getDate()}
              </p>
            </div>
          ))}
        </div>
        {bars.length > 0 && (
          <div
            className="grid auto-rows-min gap-y-1 border-b border-border bg-panel/60 py-2"
            style={columns}
          >
            <WeekTasks items={bars} days={days} pointed />
          </div>
        )}
        <div className="grid flex-1" style={columns}>
          {days.map((day) => (
            <WeekColumn
              key={day}
              day={day}
              tasks={loose.filter((task) => spanOf(task)?.end === day)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
