import type { Task } from "@devidian/shared";
import { useTaskListContext } from "../task-list-context.js";
import { ProjectCell } from "./ProjectCell.js";

// My tasks only: which project the task is in, to change it from the panel too.
export function ProjectField({ task }: { task: Task }) {
  const { myTasks } = useTaskListContext();
  if (!myTasks) {
    return null;
  }
  return (
    <div className="flex items-center gap-4">
      <span className="w-28 shrink-0 text-sm text-text-muted">Project</span>
      <div className="h-8 min-w-0 flex-1">
        <ProjectCell task={task} />
      </div>
    </div>
  );
}
