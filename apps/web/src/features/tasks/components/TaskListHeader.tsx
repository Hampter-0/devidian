import { cn } from "../../../lib/cn.js";
import { useTaskListContext } from "../task-list-context.js";
import { columnsFor } from "./task-columns.js";

export function TaskListHeader() {
  const context = useTaskListContext();
  return (
    <div
      aria-hidden
      className={cn("mx-6 mb-4 border-t text-xs text-text-muted", columnsFor(context))}
    >
      <span className="py-2 pl-14">Name</span>
      <span className="hidden px-3 py-2 md:block">Assignees</span>
      <span className="px-3 py-2">Due date</span>
      <span className="hidden px-3 py-2 xl:block">Priority</span>
      {context.myTasks && (
        <>
          <span className="hidden px-3 py-2 md:block">Projects</span>
          <span className="hidden px-3 py-2 xl:block">Task visibility</span>
        </>
      )}
      <span className="hidden md:block" />
    </div>
  );
}
