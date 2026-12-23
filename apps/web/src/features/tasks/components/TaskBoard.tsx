import { Plus } from "lucide-react";
import { useState } from "react";
import { cn } from "../../../lib/cn.js";
import { LOOSE_ID } from "../folding.js";
import { firstAddTarget, isShown } from "../task-order.js";
import { useTaskView, type TaskViewProps } from "../use-task-view.js";
import { BoardColumn } from "./BoardColumn.js";
import { FieldBoardColumn } from "./FieldBoardColumn.js";
import { TaskToolbar } from "./TaskToolbar.js";
import { TaskViewFrame } from "./TaskViewFrame.js";

// The line that shows where a dragged section will land, as tall as the columns.
const DROP_BEFORE =
  "before:absolute before:inset-y-0 before:-left-2 before:w-0.5 before:rounded-full before:bg-obsidian-500";

export function TaskBoard(props: TaskViewProps) {
  const view = useTaskView({ ...props, layout: "board" });
  const { groups, fieldGroups, sorted, canAdd, context } = view;
  const { drag, sections, folding, myTasks } = context;
  const [adding, setAdding] = useState<{ sectionId: string | null } | null>(null);

  function startAdding(sectionId: string | null) {
    folding.open(sectionId ?? LOOSE_ID);
    setAdding({ sectionId });
  }

  // A section dropped here lands before the column at this index.
  function lineBefore(sectionIndex: number) {
    return drag.spot?.kind === "section" && drag.spot.index === sectionIndex;
  }

  return (
    <TaskViewFrame view={view} fill className="-mt-4">
      <TaskToolbar
        view={view}
        settings={props.settings}
        layout="board"
        onSettingsChange={props.onSettingsChange}
        onAdd={() => {
          startAdding(firstAddTarget(groups, myTasks));
        }}
      />
      <div className="flex min-h-0 flex-1 gap-4 overflow-x-auto px-6 pb-3 md:px-10">
        {fieldGroups?.map((group) => (
          <FieldBoardColumn key={group.id} group={group} />
        ))}
        {!fieldGroups &&
          groups.map((group, index) => {
            const id = group.section?.id ?? null;
            return (
              isShown(group, {
                sectionCount: sorted.length,
                myTasks,
                hideEmpty: folding.hideEmpty,
                busy: adding?.sectionId === id || (id !== null && sections.fresh === id),
              }) && (
                <div
                  key={id ?? "loose"}
                  className={cn("relative h-full", lineBefore(index - 1) && DROP_BEFORE)}
                >
                  <BoardColumn
                    group={group}
                    sectionIndex={index - 1}
                    canAdd={canAdd}
                    adding={canAdd && adding?.sectionId === id}
                    onAddStart={() => {
                      startAdding(id);
                    }}
                    onAddDone={() => {
                      setAdding(null);
                    }}
                  />
                </div>
              )
            );
          })}
        {!fieldGroups && (
          <div className={cn("relative h-full", lineBefore(sorted.length) && DROP_BEFORE)}>
            <button
              type="button"
              onClick={() => void sections.add()}
              className="flex h-12 shrink-0 cursor-pointer items-center gap-1 rounded-md px-3 text-sm font-medium whitespace-nowrap text-text-muted hover:bg-panel-raised/40 hover:text-text"
            >
              <Plus className="size-4" />
              Add section
            </button>
          </div>
        )}
      </div>
    </TaskViewFrame>
  );
}
