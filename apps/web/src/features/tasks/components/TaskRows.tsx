import type { Task } from "@devidian/shared";
import { Fragment, type DragEvent } from "react";
import { useGradualList } from "../../../lib/use-gradual-list.js";
import { useTaskListContext } from "../task-list-context.js";
import { AddTaskRow } from "./AddTaskRow.js";
import { DropLine } from "./DropLine.js";
import { ROW_HEIGHT } from "./row-highlight.js";
import { SubtaskRows } from "./SubtaskRows.js";
import { TaskRow } from "./TaskRow.js";

interface TaskRowsProps {
  label: string;
  tasks: Task[];
  // The section or sprint the rows are in; null for the tasks without one.
  placeId: string | null;
  // Nothing can be dropped here.
  fixed?: boolean;
  canAdd: boolean;
  adding: boolean;
  // Shown when there are no tasks.
  empty?: string;
  onAdd: (title: string) => Promise<void>;
  onAddStart: () => void;
  onAddDone: () => void;
}

// The rows of one group in a list, with the place to drop tasks and to add one.
export function TaskRows(props: TaskRowsProps) {
  const {
    label,
    tasks,
    placeId,
    fixed = false,
    adding,
    empty,
    onAdd,
    onAddStart,
    onAddDone,
  } = props;
  const { drag } = useTaskListContext();
  const draggingTask = drag.dragging?.kind === "task" && !fixed;
  // What is typed goes after the last row.
  const { shown, more } = useGradualList(tasks, { itemHeight: ROW_HEIGHT, all: adding });
  const showsAdd = props.canAdd && !adding;

  function dropAt(index: number) {
    return {
      onDragOver: (event: DragEvent<HTMLElement>) => {
        drag.over(event, { kind: "task", sectionId: placeId, index });
      },
      onDrop: drag.drop,
    };
  }

  function lineAt(index: number) {
    const { spot } = drag;
    if (spot?.kind !== "task" || spot.sectionId !== placeId || spot.index !== index) {
      return null;
    }
    return (
      <li aria-hidden>
        <DropLine />
      </li>
    );
  }

  return (
    <ul aria-label={label} className="mx-6 border-t border-border">
      {shown.map((task, index) => (
        <Fragment key={task.id}>
          {lineAt(index)}
          <TaskRow task={task} index={index} />
          <SubtaskRows parent={task} />
        </Fragment>
      ))}
      {empty && tasks.length === 0 && !adding && (
        <li
          {...(!fixed && dropAt(0))}
          className="flex h-9 items-center border-b border-border pl-8 md:pl-14 text-sm text-text-muted"
        >
          {empty}
        </li>
      )}
      {more}
      {lineAt(tasks.length)}
      {adding && <AddTaskRow onAdd={onAdd} onDone={onAddDone} />}
      {showsAdd && (
        <li {...dropAt(tasks.length)}>
          <button
            type="button"
            onClick={onAddStart}
            className="flex h-9 w-full cursor-pointer items-center pl-8 md:pl-14 text-sm text-text-muted hover:bg-panel-raised/60 hover:text-text"
          >
            <span className="md:sticky md:left-20">Add task</span>
          </button>
        </li>
      )}
      {draggingTask && !showsAdd && !empty && tasks.length === 0 && (
        <li
          {...dropAt(0)}
          className="flex h-9 items-center border-b border-dashed border-border pl-8 md:pl-14 text-xs text-text-muted"
        >
          Drop here
        </li>
      )}
    </ul>
  );
}
