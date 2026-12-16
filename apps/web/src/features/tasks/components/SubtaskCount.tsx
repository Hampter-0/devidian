import { ListTree } from "lucide-react";
import { useTaskListContext } from "../task-list-context.js";

// How many of a task's subtasks are done, e.g. 1/3.
export function SubtaskCount({ taskId }: { taskId: string }) {
  const subtasks = useTaskListContext().subtasks.get(taskId) ?? [];
  if (subtasks.length === 0) {
    return null;
  }
  const done = subtasks.filter((subtask) => subtask.completed).length;
  return (
    <span
      aria-label={`${String(done)} of ${String(subtasks.length)} subtasks done`}
      className="flex shrink-0 items-center gap-1 text-xs text-text-muted tabular-nums"
    >
      <ListTree className="size-3.5" />
      {done}/{subtasks.length}
    </span>
  );
}
