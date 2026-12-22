import { ListTree } from "lucide-react";
import { cn } from "../../../lib/cn.js";
import { useTaskListContext } from "../task-list-context.js";

interface SubtaskCountProps {
  taskId: string;
  // On a card it opens the subtasks right there.
  open?: boolean;
  onToggle?: () => void;
}

const LOOK = "flex shrink-0 items-center gap-1 px-1 text-xs text-text-muted tabular-nums";

// How many subtasks a task has.
export function SubtaskCount({ taskId, open, onToggle }: SubtaskCountProps) {
  const subtasks = useTaskListContext().subtasks.get(taskId) ?? [];
  if (subtasks.length === 0) {
    return null;
  }
  const done = subtasks.filter((subtask) => subtask.completed).length;
  const label = `${String(done)} of ${String(subtasks.length)} subtasks done`;
  if (!onToggle) {
    return (
      <span aria-label={label} title={label} className={LOOK}>
        {subtasks.length}
        <ListTree className="size-3.5" />
      </span>
    );
  }
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={open}
      title={label}
      onClick={onToggle}
      className={cn(LOOK, "h-7 cursor-pointer rounded-md hover:bg-border/70 hover:text-text")}
    >
      {subtasks.length}
      <ListTree className="size-3.5" />
    </button>
  );
}
