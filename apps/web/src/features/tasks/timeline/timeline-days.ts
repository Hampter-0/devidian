import { daysBetween, type Task } from "@devidian/shared";
import { addDays } from "../../../lib/iso-date.js";
import { spanOf, type Span } from "../calendar/calendar-dates.js";
import { monthOf } from "../calendar/calendar-days.js";
import { weekStart } from "../task-dates.js";
import type { TimelineZoom } from "../use-list-options.js";

// How wide a day is.
export const DAY_WIDTH: Record<TimelineZoom, number> = { weeks: 40, months: 14, quarters: 5 };
export const ROW_HEIGHT = 44;
export const HEADING_HEIGHT = 56;

const BEFORE = 28;
const AFTER = 120;
// A date far away by mistake doesn't make the timeline endless.
const FURTHEST = 730;

const first = (days: string[]) => [...days].sort()[0] ?? "";
const last = (days: string[]) => [...days].sort().at(-1) ?? "";

// Whole weeks around today and every task that isn't too far away.
export function daysToShow(tasks: Task[], today: string) {
  const spans = tasks.flatMap((task) => spanOf(task) ?? []);
  const earliest = first([
    addDays(today, -BEFORE),
    ...spans.map(({ start }) => addDays(start, -7)),
  ]);
  const latest = last([addDays(today, AFTER), ...spans.map(({ end }) => addDays(end, 28))]);
  const from = weekStart(last([earliest, addDays(today, -FURTHEST)]));
  const until = first([latest, addDays(today, FURTHEST)]);
  const count = (Math.floor(daysBetween(from, until) / 7) + 1) * 7;
  return Array.from({ length: count }, (_, index) => addDays(from, index));
}

export interface Stretch {
  // Its first day, and how many of its days show.
  day: string;
  count: number;
}

export function monthsIn(days: string[]): Stretch[] {
  const months = new Map<string, Stretch>();
  for (const day of days) {
    const month = monthOf(day);
    const known = months.get(month) ?? { day: month, count: 0 };
    months.set(month, { ...known, count: known.count + 1 });
  }
  return [...months.values()];
}

// The part of a task that shows: which day it starts at and how many it takes.
export function placeOf(span: Span, days: string[]) {
  const [from = ""] = days;
  const start = Math.max(0, daysBetween(from, span.start));
  const end = Math.min(days.length - 1, daysBetween(from, span.end));
  if (end < 0 || start > days.length - 1) {
    return undefined;
  }
  return { start, count: end - start + 1 };
}

interface RowRules {
  // Whether a row to type in comes first, and whether groups have a heading.
  adding: boolean;
  headings: boolean;
}

// The middle of every row in sight, counted from the top.
export function rowPlaces(groups: { tasks: Task[]; folded: boolean }[], rules: RowRules) {
  const places: { task: Task; y: number }[] = [];
  let top = Number(rules.adding) * ROW_HEIGHT;
  for (const { tasks, folded } of groups) {
    top += Number(rules.headings) * HEADING_HEIGHT;
    if (!folded) {
      places.push(...rowsFrom(tasks, top));
      top += tasks.length * ROW_HEIGHT;
    }
  }
  return places;
}

function rowsFrom(tasks: Task[], top: number) {
  return tasks.map((task, index) => ({ task, y: top + (index + 0.5) * ROW_HEIGHT }));
}
