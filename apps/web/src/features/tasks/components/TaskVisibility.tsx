import type { Task } from "@devidian/shared";
import { Building2, Lock, UsersRound } from "lucide-react";
import { useTaskListContext } from "../task-list-context.js";

// Who can open the task: the workspace, the people of its projects, or only the people on it.
export function TaskVisibility({ task }: { task: Task }) {
  const { workspaceName, findTask, userId } = useTaskListContext();
  const root = findTask(task.parentId ?? "") ?? task;
  if (root.isPublic) {
    return (
      <>
        <Building2 className="size-3.5 shrink-0" />
        <span className="truncate">{workspaceName}</span>
      </>
    );
  }
  if (root.projects.length > 0) {
    return (
      <>
        <UsersRound className="size-3.5 shrink-0" />
        <span className="truncate">Project members</span>
      </>
    );
  }
  if (root.collaborators.some(({ id }) => id !== userId)) {
    return (
      <>
        <UsersRound className="size-3.5 shrink-0" />
        <span className="truncate">Collaborators</span>
      </>
    );
  }
  return (
    <>
      <Lock className="size-3.5 shrink-0" />
      Only me
    </>
  );
}
