import { cn } from "../../../lib/cn.js";
import { taskColumns } from "./task-columns.js";

export function TaskListHeader() {
  return (
    <div aria-hidden className={cn("mx-6 mb-4 border-t text-xs text-text-muted", taskColumns)}>
      <span className="py-2 pl-14">Name</span>
      <span className="hidden px-3 py-2 md:block">Assignees</span>
      <span className="px-3 py-2">Due date</span>
      <span className="hidden px-3 py-2 xl:block">Priority</span>
      <span className="hidden md:block" />
    </div>
  );
}
