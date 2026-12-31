import { Plus } from "lucide-react";
import { Fragment } from "react";
import { useGradualList } from "../../../lib/use-gradual-list.js";
import { LOOSE_ID } from "../folding.js";
import { useTaskListContext } from "../task-list-context.js";
import type { TaskGroup } from "../task-order.js";
import { inRightHalf } from "../use-drag-and-drop.js";
import { AddTaskCard } from "./AddTaskCard.js";
import { BoardColumnHeader } from "./BoardColumnHeader.js";
import { CardColumn } from "./CardColumn.js";
import { TaskCard } from "./TaskCard.js";

interface BoardColumnProps {
  group: TaskGroup;
  sectionIndex: number;
  canAdd: boolean;
  adding: boolean;
  onAddStart: () => void;
  onAddDone: () => void;
}

function CardDropLine() {
  return <li aria-hidden className="relative z-10 -my-1 h-0.5 rounded-full bg-obsidian-500" />;
}

export function BoardColumn(props: BoardColumnProps) {
  const { group, sectionIndex, canAdd, adding, onAddStart, onAddDone } = props;
  const { actions, drag, looseName } = useTaskListContext();
  const sectionId = group.section?.id ?? null;
  const name = group.section?.name ?? looseName;
  const { spot } = drag;
  // What is typed goes after the last card.
  const { shown, more } = useGradualList(group.tasks, { all: adding });

  function lineAt(index: number) {
    if (spot?.kind !== "task" || spot.sectionId !== sectionId || spot.index !== index) {
      return null;
    }
    return <CardDropLine />;
  }

  return (
    <CardColumn
      id={sectionId ?? LOOSE_ID}
      name={name}
      count={group.tasks.length}
      header={
        <BoardColumnHeader
          section={group.section}
          index={sectionIndex}
          count={group.tasks.length}
          onAddTask={onAddStart}
        />
      }
      onDragOver={(event) => {
        if (drag.dragging?.kind === "task") {
          drag.over(event, { kind: "task", sectionId, index: group.tasks.length });
          return;
        }
        if (group.section) {
          drag.over(event, { kind: "section", index: sectionIndex + Number(inRightHalf(event)) });
        }
      }}
      onDrop={drag.drop}
    >
      {shown.map((task, index) => (
        <Fragment key={task.id}>
          {lineAt(index)}
          <TaskCard task={task} index={index} />
        </Fragment>
      ))}
      {more}
      {lineAt(group.tasks.length)}
      {adding && (
        <AddTaskCard onAdd={(title) => actions.add(title, sectionId)} onDone={onAddDone} />
      )}
      {/* Inside the list, so it scrolls with the cards and keeps the same gap. */}
      {canAdd && !adding && (
        <li role="none">
          <button
            type="button"
            onClick={onAddStart}
            className="flex h-9 w-full cursor-pointer items-center gap-1 rounded-lg px-3 text-sm font-medium text-text-muted hover:bg-panel-raised hover:text-text"
          >
            <Plus className="size-4" />
            Add task
          </button>
        </li>
      )}
    </CardColumn>
  );
}
