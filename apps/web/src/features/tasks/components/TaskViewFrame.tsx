import type { ReactNode } from "react";
import { cn } from "../../../lib/cn.js";
import { TaskListContext } from "../task-list-context.js";
import type { TaskView } from "../use-task-view.js";
import { SelectionBar } from "./SelectionBar.js";
import { TaskDetails } from "./TaskDetails.js";
import { TaskOverlays } from "./TaskOverlays.js";

interface TaskViewFrameProps {
  view: TaskView;
  // Fills the page down to the bottom instead of growing with what is in it.
  fill?: boolean;
  className?: string;
  children: ReactNode;
}

export function TaskViewFrame(props: TaskViewFrameProps) {
  const { view, fill = false, className, children } = props;
  const { context, open } = view;
  return (
    <TaskListContext.Provider value={context}>
      {/* On wide screens the view makes room for the panel instead of hiding under it. */}
      <div
        data-fill-page={fill || undefined}
        className={cn(className, fill && "flex min-h-0 flex-1 flex-col", open && "lg:pr-[36rem]")}
      >
        {children}
      </div>
      <SelectionBar />
      {open && <TaskDetails task={open} actions={context.actions} onClose={view.close} />}
      <TaskOverlays />
    </TaskListContext.Provider>
  );
}
