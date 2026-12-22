import { taskRef, type Task } from "@devidian/shared";
import { cn } from "../../../lib/cn.js";
import { useTaskListContext } from "../task-list-context.js";
import { CompleteButton } from "../../../components/ui/CompleteButton.js";

// A card's subtasks, opened under it.
export function CardSubtasks({ parent }: { parent: Task }) {
  const { subtasks, actions, onOpen } = useTaskListContext();
  return (
    <ul
      aria-label={`Subtasks of ${parent.title}`}
      className="relative z-10 mt-2 border-t border-border pt-1"
    >
      {(subtasks.get(parent.id) ?? []).map((subtask) => (
        <li key={subtask.id} className="flex min-h-8 items-center gap-2 rounded hover:bg-border/40">
          <CompleteButton
            type={subtask.type}
            approval={subtask.approval}
            completed={subtask.completed}
            taskRef={taskRef(subtask.projectKey, subtask.number)}
            onToggle={() => void actions.toggle(subtask)}
          />
          <button
            type="button"
            onClick={() => {
              onOpen(subtask);
            }}
            className={cn(
              "min-w-0 flex-1 cursor-pointer truncate py-1 text-left text-xs",
              subtask.completed && "text-text-muted",
            )}
          >
            {subtask.title}
          </button>
        </li>
      ))}
    </ul>
  );
}
