import type { Task } from "@devidian/shared";
import { cn } from "../../../lib/cn.js";
import type { Side } from "../dates/date-changes.js";
import { useCalendarContext } from "./calendar-context.js";
import { spanOf } from "./calendar-dates.js";

const PLACES: Record<Side, string> = { start: "left-0 rounded-l-md", due: "right-0 rounded-r-md" };

// The end of a task, to pull it to an earlier or later day.
export function StretchHandle({ task, side }: { task: Task; side: Side }) {
  const { drag } = useCalendarContext();
  return (
    <span
      aria-hidden
      data-stretch={side}
      draggable
      onDragStart={(event) => {
        const day = spanOf(task)?.end ?? "";
        drag.start(event, { task, tasks: [task], day, side });
      }}
      className={cn(
        "absolute inset-y-0 z-20 w-1.5 cursor-ew-resize opacity-0 group-hover/task:opacity-100 hover:bg-black/30",
        PLACES[side],
      )}
    />
  );
}
