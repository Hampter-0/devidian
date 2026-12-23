import type { Sprint, Task } from "@devidian/shared";
import { byPosition } from "../task-order.js";
import type { ViewSettings } from "../view-settings.js";

export interface SprintGroup {
  // Null for the backlog.
  sprint: Sprint | null;
  tasks: Task[];
}

export interface Totals {
  tasks: number;
  done: number;
  points: number;
  donePoints: number;
}

function pointsOf(tasks: Task[]) {
  return tasks.reduce((sum, { estimate }) => sum + (estimate ?? 0), 0);
}

export function totalsOf(tasks: Task[]): Totals {
  const done = tasks.filter(({ completed }) => completed);
  return {
    tasks: tasks.length,
    done: done.length,
    points: pointsOf(tasks),
    donePoints: pointsOf(done),
  };
}

// The project's own tasks; the ones it shares are planned in their own project.
export function plannable(tasks: Task[], projectKey: string) {
  return tasks.filter((task) => task.projectKey === projectKey && task.parentId === null);
}

export function shows(task: Task, show: ViewSettings["show"]) {
  return show === "all" || task.completed === (show === "completed");
}

// The backlog is what is still to do; what gets completed while you look stays until you return.
export function inBacklog(task: Task, openedAt: string, show: ViewSettings["show"]) {
  if (task.sprint) {
    return false;
  }
  return show === "completed" || task.completedAt === null || task.completedAt >= openedAt;
}

interface GroupRules {
  show: ViewSettings["show"];
  openedAt: string;
}

// Every sprint with its tasks in their order, then the backlog.
export function groupBySprint(tasks: Task[], sprints: Sprint[], rules: GroupRules): SprintGroup[] {
  const shown = tasks.filter((task) => shows(task, rules.show)).sort(byPosition);
  const groups = sprints.map((sprint) => ({
    sprint,
    tasks: shown.filter((task) => task.sprint?.id === sprint.id),
  }));
  const backlog = shown.filter((task) => inBacklog(task, rules.openedAt, rules.show));
  return [...groups, { sprint: null, tasks: backlog }];
}
