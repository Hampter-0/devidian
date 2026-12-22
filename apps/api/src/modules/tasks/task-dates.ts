import {
  daysBetween,
  nextRepeat,
  shiftDay,
  type Repeat,
  type Task,
  type UpdateTaskInput,
} from "@devidian/shared";

// A time only means something next to its day, and only a task with a due date can repeat.
export function withDateRules(input: UpdateTaskInput, before: Task): UpdateTaskInput {
  const { dueDate = before.dueDate, startDate = before.startDate } = input;
  const rules: UpdateTaskInput = {};
  if (dueDate === null) {
    rules.dueTime = null;
    rules.repeat = null;
  }
  if (startDate === null) {
    rules.startTime = null;
  }
  return { ...input, ...rules };
}

function todayIn(timezone: string | null | undefined, now: Date) {
  // Swedish writes dates as 2026-12-24.
  return now.toLocaleDateString("sv-SE", { timeZone: timezone ?? "UTC" });
}

export interface NextRound {
  repeat: Repeat;
  // How far every date of the task and its subtasks moves.
  days: number;
}

// Set when completing the task makes it come back.
export function nextRound(
  before: Task,
  after: Task,
  timezone: string | null | undefined,
  now = new Date(),
): NextRound | undefined {
  if (before.completed || !after.completed || !after.repeat || !after.dueDate) {
    return undefined;
  }
  const next = nextRepeat(after.repeat, after.dueDate, todayIn(timezone, now));
  return { repeat: after.repeat, days: daysBetween(after.dueDate, next) };
}

export function shiftedDates(
  row: { dueDate: string | null; startDate: string | null },
  days: number,
) {
  return { dueDate: shiftDay(row.dueDate, days), startDate: shiftDay(row.startDate, days) };
}
