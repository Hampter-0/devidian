import type { Task } from "@devidian/shared";
import { spanOf, type Span } from "./calendar-dates.js";

export interface Placed {
  task: Task;
  // The first and last column it covers.
  from: number;
  to: number;
  // How far down; tasks that share a day never share a lane.
  lane: number;
  // It started before this week, or goes on after it.
  before: boolean;
  after: boolean;
}

function columnsOf(span: Span, days: string[]) {
  const from = days.findIndex((day) => day >= span.start);
  const to = days.findLastIndex((day) => day <= span.end);
  if (from === -1 || to < from) {
    return undefined;
  }
  return { from, to };
}

function placed(task: Task, days: string[]) {
  const span = spanOf(task);
  const columns = span && columnsOf(span, days);
  if (!columns) {
    return [];
  }
  const before = span.start < (days[0] ?? "");
  const after = span.end > (days.at(-1) ?? "");
  return [{ task, ...columns, lane: 0, before, after }];
}

// Long tasks first, so they line up on top; on one day a task without a time goes before the rest.
function byPlace(a: Placed, b: Placed) {
  const [timeA, timeB] = [a.task.dueTime ?? "", b.task.dueTime ?? ""];
  return a.from - b.from || b.to - a.to || timeA.localeCompare(timeB);
}

// The tasks that show in a week, each in the first lane that is free on all of its days.
export function placeInWeek(tasks: Task[], days: string[]): Placed[] {
  const lastColumn: number[] = [];
  const found = tasks.flatMap((task) => placed(task, days)).sort(byPlace);
  return found.map((item) => {
    const free = lastColumn.findIndex((column) => column < item.from);
    const lane = [free, lastColumn.length].find((index) => index >= 0) ?? 0;
    lastColumn[lane] = item.to;
    return { ...item, lane };
  });
}

// The first free lane below everything on a day.
export function laneAfter(items: Placed[], column: number) {
  const lanes = items.filter(({ from, to }) => from <= column && to >= column);
  return Math.max(-1, ...lanes.map(({ lane }) => lane)) + 1;
}
