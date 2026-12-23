import { daysBetween, type TaskDates } from "@devidian/shared";
import { addDays } from "../../../lib/iso-date.js";
import { withDay, type DateChanges, type Side } from "../dates/date-changes.js";

export interface Span {
  start: string;
  end: string;
}

// The days a task takes on the calendar; nothing for one without dates.
export function spanOf({ startDate, dueDate }: TaskDates): Span | undefined {
  const start = startDate ?? dueDate;
  const end = dueDate ?? startDate;
  if (!start || !end) {
    return undefined;
  }
  return { start, end };
}

export function isMultiDay(dates: TaskDates) {
  const span = spanOf(dates);
  return span !== undefined && span.start < span.end;
}

function shifted(day: string | null, days: number) {
  return day && addDays(day, days);
}

// The day it was picked up by goes to `day`, and the rest of the task goes along.
export function movedTo(dates: TaskDates, grabbed: string, day: string): DateChanges {
  if (!spanOf(dates)) {
    return { dueDate: day };
  }
  const days = daysBetween(grabbed, day);
  return { startDate: shifted(dates.startDate, days), dueDate: shifted(dates.dueDate, days) };
}

// Pulls one end of the task to `day`; the other end stays, and the two never cross.
export function stretchedTo(dates: TaskDates, side: Side, day: string): DateChanges {
  const span = spanOf(dates);
  if (!span) {
    return {};
  }
  const both = { ...dates, startDate: span.start, dueDate: span.end };
  if (side === "due") {
    const end = [day, span.start].sort()[1] ?? day;
    return { startDate: span.start, ...withDay("due", end, both) };
  }
  const start = [day, span.end].sort()[0] ?? day;
  return { dueDate: span.end, ...withDay("start", start, both) };
}
