import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { LOOSE_ID } from "../folding.js";
import { firstAddTarget, isShown } from "../task-order.js";
import { useTaskView, type TaskViewProps } from "../use-task-view.js";
import { DropLine } from "./DropLine.js";
import { FieldGroupView } from "./FieldGroupView.js";
import { TaskGroupView } from "./TaskGroupView.js";
import { listWidthOf } from "./task-columns.js";
import { TaskListHeader } from "./TaskListHeader.js";
import { TaskToolbar } from "./TaskToolbar.js";
import { TaskViewFrame } from "./TaskViewFrame.js";

function SectionDropLine() {
  return (
    <div className="mx-6">
      <DropLine />
    </div>
  );
}

export function TaskList(props: TaskViewProps) {
  const view = useTaskView(props);
  const { groups, fieldGroups, sorted, canAdd, context } = view;
  const { drag, sections, folding, myTasks } = context;
  const width = listWidthOf(context.columns);
  const [adding, setAdding] = useState<{ sectionId: string | null } | null>(null);
  const isEmpty = view.tasks.length === 0 && sorted.length === 0 && props.settings.show === "all";

  function startAdding(sectionId: string | null) {
    folding.open(sectionId ?? LOOSE_ID);
    setAdding({ sectionId });
  }

  return (
    <TaskViewFrame view={view} fill className="-mt-4">
      <TaskToolbar
        view={view}
        layout="list"
        settings={props.settings}
        onSettingsChange={props.onSettingsChange}
        onAdd={() => {
          startAdding(firstAddTarget(groups, myTasks));
        }}
      />
      {/* Fills the page, so the sideways scrollbar is always at the bottom of the screen. */}
      <div className="min-h-0 flex-1 overflow-auto pb-10">
        <div className={width.className} style={width.style}>
          <TaskListHeader projectKey={props.projectKey} options={view.options} />
          {fieldGroups?.map((group) => (
            <FieldGroupView key={group.id} group={group} />
          ))}
          {!fieldGroups &&
            groups.map((group, index) => {
              const id = group.section?.id ?? null;
              const sectionIndex = index - 1;
              return (
                isShown(group, {
                  sectionCount: sorted.length,
                  myTasks,
                  hideEmpty: folding.hideEmpty,
                  busy: adding?.sectionId === id || (id !== null && sections.fresh === id),
                }) && (
                  <div key={id ?? "loose"}>
                    {drag.spot?.kind === "section" && drag.spot.index === sectionIndex && (
                      <SectionDropLine />
                    )}
                    <TaskGroupView
                      group={group}
                      sectionIndex={sectionIndex}
                      collapsed={folding.isFolded(id ?? LOOSE_ID)}
                      canAdd={canAdd}
                      adding={canAdd && adding?.sectionId === id}
                      onToggle={() => {
                        folding.toggle(id ?? LOOSE_ID);
                      }}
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
          {isEmpty && !adding && (
            <p className="mx-6 border-b border-border py-3 pl-8 text-sm text-text-muted md:pl-14">
              No tasks yet.
            </p>
          )}
          {drag.spot?.kind === "section" && drag.spot.index === sorted.length && (
            <SectionDropLine />
          )}
          {!fieldGroups && (
            <div className="ml-6 w-fit pt-3 md:sticky md:left-6">
              <Button variant="ghost" size="sm" onClick={() => void sections.add()}>
                <Plus />
                Add section
              </Button>
            </div>
          )}
        </div>
      </div>
    </TaskViewFrame>
  );
}
