import { TaskListContext } from "../task-list-context.js";
import { useTaskView, type TaskViewProps } from "../use-task-view.js";
import { TaskOverlays } from "./TaskOverlays.js";
import { TaskPanel } from "./TaskPanel.js";

// One task in the panel at the side, for pages that don't show a view of tasks themselves.
export function OpenTask(props: TaskViewProps) {
  const { context, open, close } = useTaskView(props);
  return (
    <TaskListContext.Provider value={context}>
      {open && <TaskPanel task={open} actions={context.actions} onClose={close} />}
      <TaskOverlays />
    </TaskListContext.Provider>
  );
}
