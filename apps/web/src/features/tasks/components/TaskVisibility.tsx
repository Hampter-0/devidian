import type { Task } from "@devidian/shared";
import { Building2, Lock } from "lucide-react";
import { useTaskListContext } from "../task-list-context.js";

// Tasks in a project are seen by the workspace; tasks without one only by you.
export function TaskVisibility({ task }: { task: Task }) {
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
