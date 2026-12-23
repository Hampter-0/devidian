import type { DragEvent } from "react";
import { useTaskListContext } from "../task-list-context.js";
import type { TaskGroup } from "../task-order.js";
import { GroupHeading } from "./GroupHeading.js";
import { SectionActions } from "./SectionActions.js";
import { SectionHeader } from "./SectionHeader.js";
import { TaskRows } from "./TaskRows.js";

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

  function dropAt(index: number) {
    return {
      onDragOver: (event: DragEvent<HTMLElement>) => {
        drag.over(event, { kind: "task", sectionId, index });
      },
      onDrop: drag.drop,
    };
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
        <TaskRows
          label={listLabel(group, looseHeading(myTasks, looseName))}
          tasks={group.tasks}
          placeId={sectionId}
          canAdd={Boolean(group.section ?? myTasks) && canAdd}
          adding={adding}
          onAdd={(title) => actions.add(title, sectionId)}
          onAddStart={onAddStart}
          onAddDone={onAddDone}
        />
      )}
    </div>
  );
}
