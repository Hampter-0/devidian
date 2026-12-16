import { taskRef, type Task } from "@devidian/shared";
import { ChevronLeft } from "lucide-react";
import { useTaskListContext } from "../task-list-context.js";

// A subtask's panel leads back to the task it belongs to.
export function ParentLink({ task, projectKey }: { task: Task; projectKey: string }) {
  const { findTask, onOpen } = useTaskListContext();
  const parent = task.parentId && findTask(task.parentId);
  if (!parent) {
    return null;
  }
  return (
    <button
      type="button"
      onClick={() => {
        onOpen(parent);
      }}
      className="-mb-3 flex max-w-full cursor-pointer items-center gap-1 text-xs text-text-muted hover:text-text"
    >
      <ChevronLeft className="size-3.5 shrink-0" />
      <span className="shrink-0 tabular-nums">{taskRef(projectKey, parent.number)}</span>
      <span className="truncate">{parent.title}</span>
    </button>
  );
}
