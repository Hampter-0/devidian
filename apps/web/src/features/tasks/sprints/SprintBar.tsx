import { Link } from "@tanstack/react-router";
import { todayIsoDate } from "../../../lib/iso-date.js";
import type { TaskView } from "../use-task-view.js";
import type { ViewSettings } from "../view-settings.js";
import { daysLabel, timeLeft } from "./sprint-days.js";
import { plannable, totalsOf } from "./sprint-groups.js";
import { SprintProgress } from "./SprintProgress.js";

const LINK = "text-obsidian-300 hover:underline";

interface SprintBarProps {
  view: TaskView;
  settings: ViewSettings;
}

// Above a view of the current sprint: which one it is, how long it takes and how far it is.
export function SprintBar({ view, settings }: SprintBarProps) {
  const { projectKey, myTasks } = view.context;
  if (settings.sprint !== "current" || myTasks) {
    return null;
  }
  const params = { key: projectKey };
  const tasks = plannable(view.tasks, projectKey).filter(
    ({ sprint }) => sprint?.state === "active",
  );
  const sprint = tasks[0]?.sprint;
  if (!sprint) {
    return (
      <p className="px-6 pb-3 text-sm text-text-muted md:px-10">
        There are no tasks in a current sprint.{" "}
        <Link to="/projects/$key/sprints" params={params} className={LINK}>
          Plan a sprint
        </Link>
      </p>
    );
  }
  const today = todayIsoDate();
  return (
    <section
      aria-label="Current sprint"
      className="flex flex-wrap items-center gap-x-4 gap-y-1 px-6 pb-3 text-sm md:px-10"
    >
      <h2 className="font-semibold">{sprint.name}</h2>
      <span className="text-text-muted">{daysLabel(sprint, today)}</span>
      <span className="text-text-muted">{timeLeft(sprint, today)}</span>
      {/* With only open or completed tasks loaded there is nothing to compare. */}
      {settings.show === "all" && <SprintProgress totals={totalsOf(tasks)} />}
      <Link to="/projects/$key/sprints" params={params} className={LINK}>
        Go to sprints
      </Link>
    </section>
  );
}
