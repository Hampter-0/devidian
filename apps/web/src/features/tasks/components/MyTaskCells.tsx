import type { Task } from "@devidian/shared";
import { Building2, Lock } from "lucide-react";
import { useTaskListContext } from "../task-list-context.js";
import { ProjectChip } from "./ProjectChip.js";

function Visibility({ task }: { task: Task }) {
  const { myTasks, projectOf } = useTaskListContext();
  if (!projectOf(task)) {
    return (
      <>
        <Lock className="size-3.5 shrink-0" />
        Only me
      </>
    );
  }
  return (
    <>
      <Building2 className="size-3.5 shrink-0" />
      <span className="truncate">{myTasks?.workspaceName}</span>
    </>
  );
}

// The Projects and Task visibility columns, only in My tasks; empty without a task.
export function MyTaskCells({ task }: { task?: Task }) {
  const { myTasks, projectOf } = useTaskListContext();
  if (!myTasks) {
    return null;
  }
  const project = task && projectOf(task);
  return (
    <>
      <div className="hidden min-w-0 items-center px-2 md:flex">
        {project && <ProjectChip project={project} />}
      </div>
      <div className="hidden min-w-0 items-center gap-1.5 px-3 text-xs text-text-muted xl:flex">
        {task && <Visibility task={task} />}
      </div>
    </>
  );
}
