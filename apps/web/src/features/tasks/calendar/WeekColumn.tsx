import type { Task } from "@devidian/shared";
import { cn } from "../../../lib/cn.js";
import { AddOnDay } from "./AddOnDay.js";
import { CalendarTask } from "./CalendarTask.js";
import { useCalendarContext } from "./calendar-context.js";
import { longDay } from "./calendar-days.js";
import { NewCalendarTask } from "./NewCalendarTask.js";

// One day of the week view with its tasks under each other.
export function WeekColumn({ day, tasks }: { day: string; tasks: Task[] }) {
  const { drag, canAdd, addingOn } = useCalendarContext();
  return (
    <div
      role="group"
      aria-label={longDay(day)}
      className={cn(
        "@container min-w-0 space-y-2 border-r border-border px-1.5 py-4 last:border-r-0",
        drag.lands(day) && "bg-obsidian-500/15",
      )}
    >
      {tasks.map((task) => (
        <CalendarTask key={task.id} task={task} days={[day]} />
      ))}
      {addingOn === day && <NewCalendarTask day={day} />}
      {canAdd && <AddOnDay day={day} className="w-full" />}
    </div>
  );
}
