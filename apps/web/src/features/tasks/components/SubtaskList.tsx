import type { Task } from "@devidian/shared";
import { CalendarDays, Plus, UserRound } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { useTaskListContext } from "../task-list-context.js";
import { useNewTaskInput } from "../use-new-task-input.js";
import { SubtaskRow } from "./SubtaskRow.js";

const CIRCLE =
  "flex size-6 items-center justify-center rounded-full border border-dashed border-text-muted/60";

function NewSubtask({ parent, onDone }: { parent: Task; onDone: () => void }) {
  const { actions } = useTaskListContext();
  const input = useNewTaskInput((title) => actions.addSubtask(parent, title), onDone);
  return (
    <input
      {...input}
      aria-label="New subtask name"
      placeholder="Write a subtask name"
      className="h-9 w-full border-b border-border bg-transparent px-1 text-sm outline-none placeholder:text-text-muted/60 focus:border-obsidian-500"
    />
  );
}

interface SubtaskListProps {
  parent: Task;
  adding: boolean;
  onAddingChange: (adding: boolean) => void;
}

// The task's subtasks, with a line under them that is always there to add one.
export function SubtaskList({ parent, adding, onAddingChange }: SubtaskListProps) {
  const subtasks = useTaskListContext().subtasks.get(parent.id) ?? [];
  function add() {
    onAddingChange(true);
  }

  return (
    <section data-part="subtasks" aria-label="Subtasks" className="space-y-1">
      <div className="flex h-8 items-center gap-2">
        <h3 className="text-sm font-medium">Subtasks</h3>
        <Button
          variant="ghost"
          size="icon"
          aria-label="New subtask"
          title="Add subtask"
          className="size-7"
          onClick={add}
        >
          <Plus />
        </Button>
      </div>
      <div className="border-t border-border">
        <ul>
          {subtasks.map((subtask) => (
            <SubtaskRow key={subtask.id} subtask={subtask} />
          ))}
        </ul>
        {adding && (
          <NewSubtask
            parent={parent}
            onDone={() => {
              onAddingChange(false);
            }}
          />
        )}
        {!adding && (
          <button
            type="button"
            onClick={add}
            className="flex h-9 w-full cursor-text items-center gap-2 border-b border-border px-1 text-sm text-text-muted/60 hover:bg-panel-raised/60"
          >
            Add subtask
            <span aria-hidden className="mr-9 ml-auto flex gap-2.5">
              <span className={CIRCLE}>
                <CalendarDays className="size-3.5" />
              </span>
              <span className={CIRCLE}>
                <UserRound className="size-3.5" />
              </span>
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
