import type { Task } from "@devidian/shared";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { useTaskListContext } from "../task-list-context.js";
import { useNewTaskInput } from "../use-new-task-input.js";
import { SubtaskRow } from "./SubtaskRow.js";

function NewSubtask({ parent, onDone }: { parent: Task; onDone: () => void }) {
  const { actions } = useTaskListContext();
  const input = useNewTaskInput((title) => actions.addSubtask(parent, title), onDone);
  return (
    <input
      {...input}
      aria-label="New subtask name"
      placeholder="Write a subtask name"
      className="mt-1 w-full rounded border border-obsidian-500 bg-transparent px-2 py-1 text-sm outline-none placeholder:text-text-muted"
    />
  );
}

export function SubtaskList({ parent }: { parent: Task }) {
  const subtasks = useTaskListContext().subtasks.get(parent.id) ?? [];
  const [adding, setAdding] = useState(false);

  return (
    <section aria-label="Subtasks" className="space-y-2">
      <h3 className="text-sm font-medium">Subtasks</h3>
      {subtasks.length > 0 && (
        <ul className="border-t border-border">
          {subtasks.map((subtask) => (
            <SubtaskRow key={subtask.id} subtask={subtask} />
          ))}
        </ul>
      )}
      {adding && (
        <NewSubtask
          parent={parent}
          onDone={() => {
            setAdding(false);
          }}
        />
      )}
      {!adding && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setAdding(true);
          }}
        >
          <Plus />
          Add subtask
        </Button>
      )}
    </section>
  );
}
