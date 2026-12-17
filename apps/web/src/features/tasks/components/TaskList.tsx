import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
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
  const { drag, sections } = context;
  const width = listWidthOf(context.columns);
  const [adding, setAdding] = useState<{ sectionId: string | null } | null>(null);
  const [collapsed, setCollapsed] = useState<string[]>([]);

  function toggle(id: string) {
    setCollapsed((current) => {
      if (current.includes(id)) {
        return current.filter((item) => item !== id);
      }
      return [...current, id];
    });
  }

  return (
    <TaskViewFrame view={view} className="-mt-4 pb-10">
      <TaskToolbar
        view={view}
        settings={props.settings}
        list={true}
        onSettingsChange={props.onSettingsChange}
        onAdd={() => {
          setAdding({ sectionId: firstAddTarget(groups) });
        }}
      />
      {/* Narrow screens scroll the list sideways rather than squeeze the names. */}
      <div className="overflow-x-auto">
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
                isShown(group, sorted.length, adding?.sectionId === null) && (
                  <div key={id ?? "loose"}>
                    {drag.spot?.kind === "section" && drag.spot.index === sectionIndex && (
                      <SectionDropLine />
                    )}
                    <TaskGroupView
                      group={group}
                      sectionIndex={sectionIndex}
                      collapsed={collapsed.includes(id ?? "loose")}
                      canAdd={canAdd}
                      adding={canAdd && adding?.sectionId === id}
                      onToggle={() => {
                        toggle(id ?? "loose");
                      }}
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
          {drag.spot?.kind === "section" && drag.spot.index === sorted.length && (
            <SectionDropLine />
          )}
          {!fieldGroups && (
            <div className="ml-6 pt-3">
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
