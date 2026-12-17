import type { ReactNode } from "react";
import { cn } from "../../../lib/cn.js";
import { AddFieldDialog } from "../fields/AddFieldDialog.js";
import { TaskListContext } from "../task-list-context.js";
import type { TaskView } from "../use-task-view.js";
import { SelectionBar } from "./SelectionBar.js";
import { TaskDetails } from "./TaskDetails.js";

interface TaskViewFrameProps {
  view: TaskView;
  className?: string;
  children: ReactNode;
}

export function TaskViewFrame({ view, className, children }: TaskViewFrameProps) {
  const { context, open } = view;
  return (
    <TaskListContext.Provider value={context}>
      {/* On wide screens the view makes room for the panel instead of hiding under it. */}
      <div className={cn(className, open && "lg:pr-[32rem]")}>{children}</div>
      <SelectionBar />
      {open && <TaskDetails task={open} actions={context.actions} onClose={view.close} />}
      <AddFieldDialog
        open={context.fieldDialog.request !== undefined}
        projectKey={context.fieldDialog.request?.projectKey ?? ""}
        editing={context.fieldDialog.request?.editing}
        onAdded={context.fieldDialog.request?.onAdded}
        fields={context.fields}
        onOpenChange={(next) => {
          if (!next) {
            context.fieldDialog.close();
          }
        }}
      />
    </TaskListContext.Provider>
  );
}
