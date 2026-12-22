import type { Task } from "@devidian/shared";
import { cn } from "../../../lib/cn.js";
import { useTaskListContext } from "../task-list-context.js";
import { TaskTitleInput } from "./TaskTitleInput.js";

interface CardTitleProps {
  task: Task;
  taskRef: string;
  editing: boolean;
}

// The card's name: a button over the whole card, or a text field while the card is edited.
export function CardTitle({ task, taskRef, editing }: CardTitleProps) {
  const { actions, onOpen } = useTaskListContext();
  if (editing) {
    return (
      <span className="relative z-10 min-w-0 flex-1">
        <TaskTitleInput
          autoFocus
          title={task.title}
          completed={task.completed}
          label={`Name of ${taskRef}`}
          className="-mx-1.5 w-full"
          onRename={(title) => void actions.update(task, { title })}
        />
      </span>
    );
  }
  return (
    // Stretched over the whole card, so a click anywhere on it opens the task.
    <button
      type="button"
      aria-label={`Open ${taskRef}`}
      onClick={() => {
        onOpen(task);
      }}
      className={cn(
        "min-w-0 flex-1 cursor-pointer text-left text-sm leading-5.5 break-words after:absolute after:inset-0 after:content-['']",
        task.completed && "text-text-muted",
      )}
    >
      {task.title}
    </button>
  );
}
