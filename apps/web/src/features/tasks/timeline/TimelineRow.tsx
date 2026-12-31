import { taskRef, type Task } from "@devidian/shared";
import { cn } from "../../../lib/cn.js";
import { useCalendarContext } from "../calendar/calendar-context.js";
import { spanOf } from "../calendar/calendar-dates.js";
import { CalendarTask } from "../calendar/CalendarTask.js";
import { useTaskListContext } from "../task-list-context.js";
import { placeOf, ROW_HEIGHT } from "./timeline-days.js";

// Thinner than this a task can't be picked up anymore.
const THINNEST = 20;

// Below this its title goes next to it on phones, which have no column with names.
const ROOM_FOR_TITLE = 120;

export const NAMES =
  "sticky left-0 z-20 hidden w-64 shrink-0 items-center border-r border-border bg-bg md:flex";

interface TimelineRowProps {
  task: Task;
  days: string[];
  dayWidth: number;
  named: boolean;
}

// One task: its name if there is a column for it, and the days it takes. Without dates a click on
// a day plans it.
export function TimelineRow({ task, days, dayWidth, named }: TimelineRowProps) {
  const { actions, onOpen, isOpen } = useTaskListContext();
  const { drag } = useCalendarContext();
  const ref = taskRef(task.projectKey, task.number);
  const span = spanOf(task);
  const place = span && placeOf(span, days);
  const width = Math.max(THINNEST, (place?.count ?? 0) * dayWidth);
  const beside = !named && width < ROOM_FOR_TITLE;
  return (
    <div role="listitem" className="group/row flex" style={{ height: ROW_HEIGHT }}>
      <div
        data-task={task.id}
        className={cn(NAMES, "pr-2 pl-8", isOpen(task) && "bg-panel-raised")}
      >
        <button
          type="button"
          title={task.title}
          onClick={() => {
            onOpen(task);
          }}
          className={cn(
            "min-w-0 cursor-pointer truncate text-left text-sm hover:underline",
            task.completed && "text-text-muted line-through",
          )}
        >
          {task.title}
        </button>
      </div>
      <div
        data-track={ref}
        title={(!span && "Click a day to plan this task") || undefined}
        style={{ width: days.length * dayWidth }}
        className={cn(
          "relative shrink-0 border-b border-border/50",
          !span && "cursor-pointer hover:bg-white/4",
        )}
        {...drag.dropOn(days)}
        onClick={(event) => {
          if (span) {
            return;
          }
          const box = event.currentTarget.getBoundingClientRect();
          const day = days[Math.floor((event.clientX - box.left) / dayWidth)];
          if (day) {
            void actions.update(task, { dueDate: day });
          }
        }}
      >
        {place && (
          <div
            className="absolute top-1 z-10"
            style={{
              left: place.start * dayWidth,
              width,
            }}
          >
            <CalendarTask
              task={task}
              days={days.slice(place.start, place.start + place.count)}
              untitled={beside}
            />
            {beside && (
              <button
                type="button"
                onClick={() => {
                  onOpen(task);
                }}
                className={cn(
                  "absolute inset-y-0 left-full max-w-56 cursor-pointer truncate pr-2 pl-3.5 text-left text-xs font-medium",
                  task.completed && "text-text-muted line-through",
                )}
              >
                {task.title}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
