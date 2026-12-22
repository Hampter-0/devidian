import {
  dayOfMonthOf,
  weekdayOf,
  weekOfMonthOf,
  type Repeat,
  type RepeatKind,
  type TaskDates,
} from "@devidian/shared";
import { spanFrom, workDays } from "../../../lib/work-days.js";

export type Side = "start" | "due";
export type DateChanges = Partial<TaskDates>;

export const NO_DATES: TaskDates = {
  dueDate: null,
  startDate: null,
  dueTime: null,
  startTime: null,
  repeat: null,
};

function sameDay({ startDate, dueDate }: TaskDates) {
  return startDate !== null && startDate === dueDate;
}

// Starting after it is due can't be, so the other time follows.
function inOrder(changes: DateChanges, dates: TaskDates, side: Side): DateChanges {
  const next = { ...dates, ...changes };
  const { startTime, dueTime } = next;
  if (!sameDay(next) || !startTime || !dueTime || startTime <= dueTime) {
    return changes;
  }
  if (side === "due") {
    return { ...changes, startTime: dueTime };
  }
  return { ...changes, dueTime: startTime };
}

// A start after the due date, or the other way around, takes the other one along.
export function withDay(side: Side, day: string, dates: TaskDates): DateChanges {
  const { startDate, dueDate } = dates;
  if (side === "due" && startDate && startDate > day) {
    return inOrder({ dueDate: day, startDate: day }, dates, side);
  }
  if (side === "due") {
    return inOrder({ dueDate: day }, dates, side);
  }
  if (dueDate && dueDate < day) {
    return inOrder({ dueDate: day, startDate: day }, dates, side);
  }
  return inOrder({ startDate: day }, dates, side);
}

// A time needs a day: the other date's, or else today.
export function withTime(side: Side, time: string, dates: TaskDates, today: string): DateChanges {
  if (side === "due") {
    const dueDate = dates.dueDate ?? dates.startDate ?? today;
    return inOrder({ dueTime: time, dueDate }, dates, side);
  }
  const startDate = dates.startDate ?? dates.dueDate ?? today;
  return inOrder({ startTime: time, startDate }, dates, side);
}

// The time goes with its day, and without a due date there is nothing to repeat.
export function withoutDay(side: Side): DateChanges {
  if (side === "due") {
    return { dueDate: null, dueTime: null, repeat: null };
  }
  return { startDate: null, startTime: null };
}

// In working days; a task with only a due date takes one.
export function durationOf({ startDate, dueDate }: TaskDates) {
  if (!dueDate) {
    return undefined;
  }
  return Math.max(1, workDays(startDate ?? dueDate, dueDate));
}

export function withDuration(days: number, dates: TaskDates): DateChanges {
  const { startDate, dueDate } = dates;
  if (startDate) {
    return { dueDate: spanFrom(startDate, days, 1) };
  }
  if (dueDate) {
    return { startDate: spanFrom(dueDate, days, -1) };
  }
  return {};
}

// What a kind of repeating starts out as, taken from the day the task is due.
export function repeatOf(kind: RepeatKind, dueDate: string, current: Repeat | null): Repeat {
  const days = [weekdayOf(dueDate)];
  const day = dayOfMonthOf(dueDate);
  if (kind === "weekly") {
    return { kind, days };
  }
  if (kind === "monthly") {
    return { kind, week: weekOfMonthOf(dueDate), weekday: weekdayOf(dueDate) };
  }
  if (kind === "periodically") {
    return { kind, after: 7 };
  }
  if (kind === "custom" && current?.kind === "monthly") {
    return { kind, unit: "month", every: 1, day };
  }
  if (kind === "custom") {
    return { kind, unit: "week", every: 1, days };
  }
  return { kind };
}
