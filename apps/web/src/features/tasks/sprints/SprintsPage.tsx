import type { Sprint } from "@devidian/shared";
import type { TaskViewProps } from "../use-task-view.js";
import { NoSprintBoard } from "./NoSprintBoard.js";
import type { SprintView } from "./sprint-view.js";
import { PlanningPoker } from "./poker/PlanningPoker.js";
import { SprintReport } from "./report/SprintReport.js";
import { SprintBoard } from "./SprintBoard.js";
import { SprintPlanning } from "./SprintPlanning.js";

interface SprintsPageProps extends TaskViewProps {
  // Without one it shows the board while a sprint is running.
  view: SprintView | undefined;
  initialSprints: Sprint[];
  onView: (view: SprintView) => void;
}

export function SprintsPage({ view, ...props }: SprintsPageProps) {
  const running = props.initialSprints.find(({ state }) => state === "active");
  if (view === "poker") {
    return <PlanningPoker {...props} />;
  }
  if (view === "report") {
    return <SprintReport {...props} />;
  }
  if (view === "planning" || (!view && !running)) {
    return <SprintPlanning {...props} />;
  }
  if (!running) {
    return <NoSprintBoard onView={props.onView} />;
  }
  return <SprintBoard {...props} running={running} />;
}
