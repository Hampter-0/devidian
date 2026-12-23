import { useAddingCard } from "../use-adding-card.js";
import { useTaskView, type TaskViewProps } from "../use-task-view.js";
import { BoardColumns } from "./BoardColumns.js";
import { TaskToolbar } from "./TaskToolbar.js";
import { TaskViewFrame } from "./TaskViewFrame.js";

export function TaskBoard(props: TaskViewProps) {
  const view = useTaskView({ ...props, layout: "board" });
  const adding = useAddingCard(view);
  return (
    <TaskViewFrame view={view} fill className="-mt-4">
      <TaskToolbar
        view={view}
        settings={props.settings}
        layout="board"
        onSettingsChange={props.onSettingsChange}
        onAdd={adding.startFirst}
      />
      <BoardColumns view={view} adding={adding} />
    </TaskViewFrame>
  );
}
