import { useCalendarContext } from "./calendar-context.js";
import { daysOfWeek } from "./calendar-days.js";
import { MonthDay } from "./MonthDay.js";
import { placeInWeek } from "./week-layout.js";
import { WeekTasks } from "./WeekTasks.js";

// A row of the month view; it grows with the tasks in it.
export function MonthWeek({ monday, month }: { monday: string; month: string }) {
  const { tasks, weekends, drag } = useCalendarContext();
  const days = daysOfWeek(monday, weekends);
  const columns = { gridTemplateColumns: `repeat(${String(days.length)}, minmax(0, 1fr))` };
  return (
    <div data-week={monday} className="relative min-h-44" {...drag.dropOn(days)}>
      <div className="absolute inset-0 grid" style={columns}>
        {days.map((day) => (
          <MonthDay key={day} day={day} month={month} />
        ))}
      </div>
      <div
        className="pointer-events-none relative grid auto-rows-min gap-y-1 pt-10 pb-9"
        style={columns}
      >
        <WeekTasks items={placeInWeek(tasks, days)} days={days} adds />
      </div>
    </div>
  );
}
