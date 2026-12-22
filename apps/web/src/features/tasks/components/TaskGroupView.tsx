import { Fragment, type DragEvent } from "react";
import { useTaskListContext } from "../task-list-context.js";
import type { TaskGroup } from "../task-order.js";
import { AddTaskRow } from "./AddTaskRow.js";
import { DropLine } from "./DropLine.js";
import { GroupHeading } from "./GroupHeading.js";
import { SectionActions } from "./SectionActions.js";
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

// Projects show no heading above the tasks without a section; My tasks calls them "Recently assigned".
function listLabel(group: TaskGroup, looseHeading: string | undefined) {
  if (group.section) {
    return `${group.section.name} tasks`;
  }
  if (looseHeading) {
    return `${looseHeading} tasks`;
  }
  return "Tasks";
}

function looseHeading(myTasks: unknown, looseName: string) {
  if (myTasks) {
    return looseName;
  }
  return undefined;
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
  const { actions, drag, myTasks, looseName } = useTaskListContext();
  const sectionId = group.section?.id ?? null;
  const draggingTask = drag.dragging?.kind === "task";
  const showsAdd = Boolean(group.section ?? myTasks) && canAdd && !adding;

  function dropAt(index: number) {
    return {
      onDragOver: (event: DragEvent<HTMLElement>) => {
        drag.over(event, { kind: "task", sectionId, index });
      },
      onDrop: drag.drop,
    };
  }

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
      {!group.section && myTasks && (
        <div {...dropAt(0)}>
          <GroupHeading
            title={looseName}
            collapsed={collapsed}
            onToggle={onToggle}
            actions={
              <SectionActions
                place={{ section: null, index: sectionIndex, board: false }}
                onAddTask={onAddStart}
              />
            }
          />
        </div>
      )}
      {!collapsed && (
        <ul
          aria-label={listLabel(group, looseHeading(myTasks, looseName))}
          className="mx-6 border-t border-border"
        >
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
          {showsAdd && (
            <li {...dropAt(group.tasks.length)}>
              <button
                type="button"
                onClick={onAddStart}
                className="flex h-9 w-full cursor-pointer items-center pl-14 text-sm text-text-muted hover:bg-panel-raised/60 hover:text-text"
              >
                <span className="md:sticky md:left-20">Add task</span>
              </button>
            </li>
          )}
          {draggingTask && !showsAdd && group.tasks.length === 0 && (
            <li
              {...dropAt(0)}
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
