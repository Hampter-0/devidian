import type { Task } from "@devidian/shared";
import { X } from "lucide-react";
import { NO_DATES } from "../dates/date-changes.js";
import { useTaskListContext } from "../task-list-context.js";
import { DueDateField } from "./DueDateField.js";

// The dates in a list's row, with a way to clear them under the pointer.
export function DueDateCell({ task, taskRef }: { task: Task; taskRef: string }) {
  const { actions } = useTaskListContext();
  const hasDates = task.dueDate !== null || task.startDate !== null;
  return (
    <div className="group/due flex h-full w-full min-w-0 items-center">
      <DueDateField
        className="h-full flex-1 text-xs"
        task={task}
        taskRef={taskRef}
        onChange={(dates) => void actions.update(task, dates)}
      />
      {hasDates && (
        <button
          type="button"
          aria-label={`Clear dates of ${taskRef}`}
          onClick={() => void actions.update(task, NO_DATES)}
          className="hidden size-6 shrink-0 cursor-pointer items-center justify-center rounded text-text-muted group-hover/due:flex hover:bg-border/70 hover:text-text"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}
