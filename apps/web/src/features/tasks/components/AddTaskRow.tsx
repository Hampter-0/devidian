import { cn } from "../../../lib/cn.js";
import { useNewTaskInput } from "../use-new-task-input.js";
import { useTaskListContext } from "../task-list-context.js";
import { MyTaskCells } from "./MyTaskCells.js";
import { columnsFor } from "./task-columns.js";

interface AddTaskRowProps {
  onAdd: (title: string) => Promise<void>;
  onDone: () => void;
  // Indented under its task, without the id column.
  subtask?: boolean;
}

export function AddTaskRow({ onAdd, onDone, subtask = false }: AddTaskRowProps) {
  const input = useNewTaskInput(onAdd, onDone);
  const context = useTaskListContext();
  const columns = columnsFor(context);

  return (
    <li className={cn("h-9", columns)}>
      <div className={cn("flex min-w-0 items-center gap-2 pr-1 pl-14", subtask && "pl-24")}>
        <svg viewBox="0 0 20 20" className="size-5 shrink-0 text-text-muted/70" aria-hidden>
          <circle cx="10" cy="10" r="9.25" strokeWidth="1.5" stroke="currentColor" fill="none" />
        </svg>
        {!subtask && <span className="hidden w-12 shrink-0 sm:block" />}
        <input
          {...input}
          {...(subtask && {
            "aria-label": "New subtask name",
            placeholder: "Write a subtask name",
          })}
          className="min-w-0 flex-1 rounded border border-obsidian-500 bg-transparent px-1.5 py-0.5 text-sm outline-none placeholder:text-text-muted"
        />
      </div>
      <span className="hidden md:block" />
      <span />
      <span className="hidden xl:block" />
      <MyTaskCells />
      <span className="hidden md:block" />
    </li>
  );
}
