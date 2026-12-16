import type { Task } from "@devidian/shared";
import { useTaskListContext } from "../task-list-context.js";
import { AddTaskRow } from "./AddTaskRow.js";
import { SubtaskListRow } from "./SubtaskListRow.js";

// The subtasks under an expanded task, with a line to add another.
export function SubtaskRows({ parent }: { parent: Task }) {
  const { subtasks, subtaskRows, actions } = useTaskListContext();
  if (!subtaskRows.isExpanded(parent.id)) {
    return null;
  }
  return (
    <>
      {(subtasks.get(parent.id) ?? []).map((subtask) => (
        <SubtaskListRow key={subtask.id} subtask={subtask} />
      ))}
      {subtaskRows.adding === parent.id && (
        <AddTaskRow
          subtask
          onAdd={(title) => actions.addSubtask(parent, title)}
          onDone={subtaskRows.stopAdding}
        />
      )}
      {subtaskRows.adding !== parent.id && (
        <li className="border-b border-border">
          <button
            type="button"
            onClick={() => {
              subtaskRows.startAdding(parent.id);
            }}
            className="flex h-9 w-full cursor-pointer items-center pl-24 text-sm text-text-muted hover:bg-panel-raised/60 hover:text-text"
          >
            Add subtask
          </button>
        </li>
      )}
    </>
  );
}
