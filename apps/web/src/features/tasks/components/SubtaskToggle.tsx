import type { Task } from "@devidian/shared";
import { ChevronRight } from "lucide-react";
import { cn } from "../../../lib/cn.js";
import { useTaskListContext } from "../task-list-context.js";

// The arrow left of a task in the list that shows its subtasks underneath.
export function SubtaskToggle({ task, taskRef }: { task: Task; taskRef: string }) {
  const { subtasks, subtaskRows } = useTaskListContext();
  if (!subtasks.has(task.id)) {
    return null;
  }
  const expanded = subtaskRows.isExpanded(task.id);
  return (
    <button
      type="button"
      aria-label={`Subtasks of ${taskRef}`}
      aria-expanded={expanded}
      onClick={() => {
        subtaskRows.toggle(task.id);
      }}
      className="absolute left-1 md:left-7 flex size-6 cursor-pointer items-center justify-center rounded text-text-muted hover:bg-border/70 hover:text-text"
    >
      <ChevronRight className={cn("size-4 transition-transform", expanded && "rotate-90")} />
    </button>
  );
}
