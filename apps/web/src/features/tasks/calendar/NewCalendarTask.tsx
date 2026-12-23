import { useNewTaskInput } from "../use-new-task-input.js";
import { useCalendarContext } from "./calendar-context.js";

// The field for a new task on a day; Enter adds it and closes the field.
export function NewCalendarTask({ day }: { day: string }) {
  const { add, stopAdding } = useCalendarContext();
  const input = useNewTaskInput((title) => {
    stopAdding();
    return add(title, day);
  }, stopAdding);
  return (
    <input
      {...input}
      className="h-9 w-full min-w-0 rounded-md border border-obsidian-500 bg-panel-raised px-2 text-xs outline-none placeholder:text-text-muted"
    />
  );
}
