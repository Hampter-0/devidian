import { CalendarTask } from "./CalendarTask.js";
import { useCalendarContext } from "./calendar-context.js";
import { NewCalendarTask } from "./NewCalendarTask.js";
import { laneAfter, type Placed } from "./week-layout.js";

interface WeekTasksProps {
  items: Placed[];
  days: string[];
  pointed?: boolean;
  // Whether a new task on one of these days is typed here.
  adds?: boolean;
}

// A week's tasks as bars over the days they take; goes in a grid with a column per day.
export function WeekTasks({ items, days, pointed, adds = false }: WeekTasksProps) {
  const { addingOn = "" } = useCalendarContext();
  const column = days.indexOf(addingOn);
  return (
    <>
      {items.map(({ task, from, to, lane, before, after }) => (
        <div
          key={task.id}
          className="min-w-0 px-1.5"
          style={{ gridColumn: `${String(from + 1)} / ${String(to + 2)}`, gridRow: lane + 1 }}
        >
          <CalendarTask
            task={task}
            days={days.slice(from, to + 1)}
            before={before}
            after={after}
            pointed={pointed}
          />
        </div>
      ))}
      {adds && column >= 0 && (
        <div
          className="pointer-events-auto min-w-0 px-1.5"
          style={{ gridColumn: column + 1, gridRow: laneAfter(items, column) + 1 }}
        >
          <NewCalendarTask day={addingOn} />
        </div>
      )}
    </>
  );
}
