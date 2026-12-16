import { Fragment } from "react";
import { useTaskListContext } from "../task-list-context.js";
import type { TaskGroup } from "../task-order.js";
import { AddTaskRow } from "./AddTaskRow.js";
import { DropLine } from "./DropLine.js";
import { SectionHeader } from "./SectionHeader.js";
import { SubtaskRows } from "./SubtaskRows.js";
import { TaskRow } from "./TaskRow.js";

interface TaskGroupViewProps {
  group: TaskGroup;
  sectionIndex: number;
  collapsed: boolean;
  canAdd: boolean;
  adding: boolean;
  onToggle: () => void;
  onAddStart: () => void;
  onAddDone: () => void;
}

function listLabel(group: TaskGroup) {
  if (!group.section) {
    return "Tasks";
  }
  return `${group.section.name} tasks`;
}

export function TaskGroupView({
  group,
  sectionIndex,
  collapsed,
  canAdd,
  adding,
  onToggle,
  onAddStart,
  onAddDone,
}: TaskGroupViewProps) {
  const { actions, drag } = useTaskListContext();
  const sectionId = group.section?.id ?? null;
  const draggingTask = drag.dragging?.kind === "task";

  function lineAt(index: number) {
    const { spot } = drag;
    if (spot?.kind !== "task" || spot.sectionId !== sectionId || spot.index !== index) {
      return null;
    }
    return (
      <li aria-hidden>
        <DropLine />
      </li>
    );
  }

  return (
    <div>
      {group.section && (
        <SectionHeader
          section={group.section}
          index={sectionIndex}
          collapsed={collapsed}
          onToggle={onToggle}
          onAddTask={onAddStart}
        />
      )}
      {!collapsed && (
        <ul aria-label={listLabel(group)} className="mx-6 border-t border-border">
          {group.tasks.map((task, index) => (
            <Fragment key={task.id}>
              {lineAt(index)}
              <TaskRow task={task} index={index} />
              <SubtaskRows parent={task} />
            </Fragment>
          ))}
          {lineAt(group.tasks.length)}
          {adding && (
            <AddTaskRow onAdd={(title) => actions.add(title, sectionId)} onDone={onAddDone} />
          )}
          {group.section && canAdd && !adding && !draggingTask && (
            <li className="border-b border-border">
              <button
                type="button"
                onClick={onAddStart}
                className="flex h-9 w-full cursor-pointer items-center pl-14 text-sm text-text-muted hover:bg-panel-raised/60 hover:text-text"
              >
                Add task
              </button>
            </li>
          )}
          {draggingTask && group.tasks.length === 0 && (
            <li
              onDragOver={(event) => {
                drag.over(event, { kind: "task", sectionId, index: 0 });
              }}
              onDrop={drag.drop}
              className="flex h-9 items-center border-b border-dashed border-border pl-14 text-xs text-text-muted"
            >
              Drop here
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
