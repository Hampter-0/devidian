import { Plus } from "lucide-react";
import { useState } from "react";
import { cn } from "../../../lib/cn.js";
import { firstAddTarget, isShown } from "../task-order.js";
import { useTaskView, type TaskViewProps } from "../use-task-view.js";
import { BoardColumn } from "./BoardColumn.js";
import { TaskToolbar } from "./TaskToolbar.js";
import { TaskViewFrame } from "./TaskViewFrame.js";

// The line that shows where a dragged section will land, as tall as the tallest column.
const DROP_BEFORE =
  "before:absolute before:inset-y-0 before:-left-2 before:w-0.5 before:rounded-full before:bg-obsidian-500";

export function TaskBoard(props: TaskViewProps) {
  const view = useTaskView(props);
  const { groups, sorted, canAdd, context } = view;
  const { drag, sections } = context;
  const [adding, setAdding] = useState<{ sectionId: string | null } | null>(null);

  // A section dropped here lands before the column at this index.
  function lineBefore(sectionIndex: number) {
    return drag.spot?.kind === "section" && drag.spot.index === sectionIndex;
  }

  return (
    <TaskViewFrame view={view} className="-mt-4 flex h-[calc(100dvh-13rem)] flex-col">
      <TaskToolbar
        canAdd={canAdd}
        failed={view.failed}
        filter={props.filter}
        labels={context.filterLabels}
        labelFilter={props.labelFilter}
        onFilterChange={props.onFilterChange}
        onLabelFilterChange={props.onLabelFilterChange}
        onAdd={() => {
          setAdding({ sectionId: firstAddTarget(groups) });
        }}
      />
      <div className="flex min-h-0 flex-1 items-start overflow-x-auto px-6 pb-6 md:px-10">
        {/* As tall as the tallest column, so the drop line matches it rather than the page. */}
        <div className="flex max-h-full gap-3">
          {groups.map((group, index) => {
            const id = group.section?.id ?? null;
            return (
              isShown(group, sorted.length, adding?.sectionId === null) && (
                <div
                  key={id ?? "loose"}
                  className={cn(
                    "relative flex max-h-full items-start self-stretch",
                    lineBefore(index - 1) && DROP_BEFORE,
                  )}
                >
                  <BoardColumn
                    group={group}
                    sectionIndex={index - 1}
                    canAdd={canAdd}
                    adding={canAdd && adding?.sectionId === id}
                    onAddStart={() => {
                      setAdding({ sectionId: id });
                    }}
                    onAddDone={() => {
                      setAdding(null);
                    }}
                  />
                </div>
              )
            );
          })}
          <div className={cn("relative self-stretch", lineBefore(sorted.length) && DROP_BEFORE)}>
            <button
              type="button"
              onClick={() => void sections.add()}
              className="flex h-12 w-72 shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3 text-sm text-text-muted hover:bg-panel-raised/40 hover:text-text"
            >
              <Plus className="size-4" />
              Add section
            </button>
          </div>
        </div>
      </div>
    </TaskViewFrame>
  );
}
