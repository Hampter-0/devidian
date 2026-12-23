import type { Sprint } from "@devidian/shared";
import { useState } from "react";
import { BoardColumns } from "../components/BoardColumns.js";
import { TaskToolbar } from "../components/TaskToolbar.js";
import { TaskViewFrame } from "../components/TaskViewFrame.js";
import { useAddingCard } from "../use-adding-card.js";
import { useTaskView, type TaskViewProps } from "../use-task-view.js";
import { plannable, shows, totalsOf } from "./sprint-groups.js";
import type { SprintView } from "./sprint-view.js";
import { SprintBoardHeading } from "./SprintBoardHeading.js";
import { SprintDialogs, type SprintDialogKind } from "./SprintDialogs.js";
import { SprintViewSwitch } from "./SprintViewSwitch.js";
import { useSprints } from "./use-sprints.js";

interface SprintBoardProps extends TaskViewProps {
  running: Sprint;
  initialSprints: Sprint[];
  onView: (view: SprintView) => void;
}

// The running sprint's tasks in the columns of the project's board.
export function SprintBoard({ running, initialSprints, onView, ...props }: SprintBoardProps) {
  const { projectKey, settings } = props;
  const view = useTaskView({
    ...props,
    layout: "board",
    settings: { ...settings, sprint: running.id },
    // The page has every task, to count the completed ones too.
    narrow: (task) => shows(task, settings.show),
  });
  const adding = useAddingCard(view);
  const sprints = useSprints(projectKey, initialSprints, view.list.refresh, onView);
  const [dialog, setDialog] = useState<SprintDialogKind>();
  const sprint = sprints.list.find(({ id }) => id === running.id) ?? running;
  const tasks = plannable(view.tasks, projectKey);

  return (
    <TaskViewFrame view={view} fill className="-mt-4">
      <TaskToolbar
        view={view}
        // Which sprint it shows isn't a filter to change here.
        settings={{ ...settings, sprint: undefined }}
        sprints={[]}
        start={<SprintViewSwitch view="board" onChange={onView} />}
        layout="board"
        onSettingsChange={props.onSettingsChange}
        onAdd={adding.startFirst}
      />
      <SprintBoardHeading
        sprint={sprint}
        totals={totalsOf(tasks.filter((task) => task.sprint?.id === sprint.id))}
        onDialog={setDialog}
      />
      <BoardColumns view={view} adding={adding} />
      <SprintDialogs
        dialog={dialog && { kind: dialog, sprint }}
        tasks={tasks}
        sprints={sprints}
        onClose={() => {
          setDialog(undefined);
        }}
      />
    </TaskViewFrame>
  );
}
