import { cn } from "../../../lib/cn.js";
import { parseIsoDate } from "../../../lib/iso-date.js";
import { useNewTaskInput } from "../use-new-task-input.js";
import { useCalendarContext } from "./calendar-context.js";

// The field for a new task on a day; Enter adds it and closes the field.
export function NewCalendarTask({ day }: { day: string }) {
  const { add, stopAdding } = useCalendarContext();
  const input = useNewTaskInput((title) => {
    stopAdding();
    return add(title, day);
  }, stopAdding);
  // Small screens have narrow days, so there it goes over the ones next to it.
  const isLate = [0, 4, 5, 6].includes(parseIsoDate(day).getDay());
  return (
    <div className={cn("flex", isLate && "justify-end")}>
      <input
        {...input}
        className="relative z-10 h-9 w-full min-w-0 max-md:w-44 max-md:shrink-0 rounded-md border border-obsidian-500 bg-panel-raised px-2 text-xs outline-none placeholder:text-text-muted"
      />
    </div>
  );
}
