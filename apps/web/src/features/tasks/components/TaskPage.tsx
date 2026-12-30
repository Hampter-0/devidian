import { CircleCheck } from "lucide-react";
import { useRef } from "react";
import { EmptyState } from "../../../components/ui/EmptyState.js";
import { TaskPointers } from "../../../components/ui/TaskPointers.js";
import { TaskListContext } from "../task-list-context.js";
import { useTaskView, type TaskViewProps } from "../use-task-view.js";
import { SaveFailed } from "./SaveFailed.js";
import { TaskPanel } from "./TaskPanel.js";
import { TaskOverlays } from "./TaskOverlays.js";

// One task on the whole page, for links and for people who only have this task.
export function TaskPage(props: TaskViewProps) {
  const { context, open, close, failed } = useTaskView(props);
  const area = useRef<HTMLDivElement>(null);
  return (
    <TaskListContext.Provider value={context}>
      <div ref={area} data-fill-page className="flex min-h-0 flex-1 flex-col">
        {failed && <SaveFailed />}
        {open && <TaskPanel task={open} actions={context.actions} onClose={close} page />}
        {!open && (
          <div className="pt-10">
            <EmptyState
              icon={<CircleCheck />}
              title="This task is gone"
              description="It was deleted."
            />
          </div>
        )}
      </div>
      <TaskPointers place={`project:${props.projectKey}`} area={area} />
      <TaskOverlays />
    </TaskListContext.Provider>
  );
}
