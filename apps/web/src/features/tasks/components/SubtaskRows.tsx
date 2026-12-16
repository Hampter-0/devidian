import type { Task } from "@devidian/shared";
import { Fragment } from "react";
import { useTaskListContext } from "../task-list-context.js";
import { AddTaskRow } from "./AddTaskRow.js";
import { DropLine } from "./DropLine.js";
import { SubtaskListRow } from "./SubtaskListRow.js";

// The subtasks under an expanded task, with a line to add another.
export function SubtaskRows({ parent }: { parent: Task }) {
  const { subtasks, subtaskRows, actions, drag } = useTaskListContext();
  const list = subtasks.get(parent.id) ?? [];
  const adding = subtaskRows.adding === parent.id;
  // Once its last subtask is moved out, a task has nothing to show until one is added again.
  if (!subtaskRows.isExpanded(parent.id) || (list.length === 0 && !adding)) {
    return null;
  }

  function lineAt(index: number) {
    const { spot } = drag;
    if (spot?.kind !== "subtask" || spot.parentId !== parent.id || spot.index !== index) {
      return null;
    }
    return (
      <li aria-hidden className="pl-24">
        <DropLine />
      </li>
    );
  }

  return (
    <>
      {list.map((subtask, index) => (
        <Fragment key={subtask.id}>
          {lineAt(index)}
          <SubtaskListRow subtask={subtask} index={index} />
        </Fragment>
      ))}
      {lineAt(list.length)}
      {adding && (
        <AddTaskRow
          subtask
          onAdd={(title) => actions.addSubtask(parent, title)}
          onDone={subtaskRows.stopAdding}
        />
      )}
      {!adding && (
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
