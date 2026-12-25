import { daysBetween, type Sprint, type Task } from "@devidian/shared";
import { addDays, toIsoDate } from "../../../../lib/iso-date.js";

export type Unit = "points" | "tasks";

const inSprint = (tasks: Task[], sprint: Sprint) =>
  tasks.filter((task) => task.sprint?.id === sprint.id);

// Points as soon as anything has an estimate, and else tasks.
export function unitOf(tasks: Task[], sprints: Sprint[]): Unit {
  const ids = new Set(sprints.map(({ id }) => id));
  const estimated = tasks.some(
    ({ sprint, estimate }) => sprint !== null && ids.has(sprint.id) && (estimate ?? 0) > 0,
  );
  if (estimated || sprints.some(({ planned }) => (planned?.points ?? 0) > 0)) {
    return "points";
  }
  return "tasks";
}

function amountOf(tasks: Task[], unit: Unit) {
  if (unit === "tasks") {
    return tasks.length;
  }
  return tasks.reduce((sum, { estimate }) => sum + (estimate ?? 0), 0);
}

const doneIn = (tasks: Task[], sprint: Sprint) =>
  inSprint(tasks, sprint).filter(({ completed }) => completed);

export interface BurndownPoint {
  // The end of this day; the first one is the start of the sprint.
  day: string;
  // Undefined for days that are still to come.
  left: number | undefined;
  ideal: number;
}

export interface Burndown {
  points: BurndownPoint[];
  total: number;
}

// How much was left at the end of every day of a sprint that has started.
export function burndownOf(
  tasks: Task[],
  sprint: Sprint,
  unit: Unit,
  today: string,
): Burndown | undefined {
  const { startDate, endDate, state, planned } = sprint;
  if (!startDate || !endDate || state === "planned") {
    return undefined;
  }
  const done = doneIn(tasks, sprint);
  let total = amountOf(inSprint(tasks, sprint), unit);
  let last = today;
  if (state === "completed") {
    // What wasn't done moved on when it was completed.
    total = Math.max(planned?.[unit] ?? 0, amountOf(done, unit));
    last = endDate;
  }
  const length = daysBetween(startDate, endDate) + 1;
  const points = Array.from({ length: length + 1 }, (_, index) => {
    const day = addDays(startDate, index - 1);
    const until = done.filter(
      ({ completedAt }) => completedAt !== null && toIsoDate(new Date(completedAt)) <= day,
    );
    let left: number | undefined;
    if (index === 0) {
      left = total;
    } else if (day <= last) {
      left = total - amountOf(until, unit);
    }
    return { day, left, ideal: total * (1 - index / length) };
  });
  return { points, total };
}

export interface SprintResult {
  id: string;
  name: string;
  done: number;
  planned: number | null;
}

const SHOWN = 8;

// What the last completed sprints got done, the oldest first.
export function velocityOf(tasks: Task[], sprints: Sprint[], unit: Unit): SprintResult[] {
  return sprints
    .filter(({ state }) => state === "completed")
    .sort((a, b) => (a.completedAt ?? "").localeCompare(b.completedAt ?? ""))
    .slice(-SHOWN)
    .map((sprint) => ({
      id: sprint.id,
      name: sprint.name,
      done: amountOf(doneIn(tasks, sprint), unit),
      planned: sprint.planned?.[unit] ?? null,
    }));
}

export function averageOf(results: SprintResult[]) {
  return results.reduce((sum, { done }) => sum + done, 0) / Math.max(1, results.length);
}

// Round numbers up to at least this much, for the lines of a chart.
export function ticksFor(most: number) {
  const steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000, 2000, 5000];
  const step = steps.find((size) => most / size <= 5) ?? Math.ceil(most / 5);
  const count = Math.max(1, Math.ceil(most / step));
  return Array.from({ length: count + 1 }, (_, index) => index * step);
}
