import { z } from "zod";

// Monday is 0, so a week reads from left to right.
const weekday = z.number().int().min(0).max(6);
const weekdays = z.array(weekday).min(1).max(7);
// Not every month has a 29th, so after the 28th comes "last".
const dayOfMonth = z.union([z.number().int().min(1).max(28), z.literal("last")]);
const weekOfMonth = z.union([z.number().int().min(1).max(4), z.literal("last")]);

export const REPEAT_KINDS = [
  "daily",
  "weekly",
  "monthly",
  "yearly",
  "periodically",
  "custom",
] as const;
export const REPEAT_EVERY_MAX = 26;
export const REPEAT_AFTER_MAX = 30;

const every = z.number().int().min(1).max(REPEAT_EVERY_MAX);

export const repeatSchema = z.union([
  z.object({ kind: z.literal("daily") }),
  z.object({ kind: z.literal("weekly"), days: weekdays }),
  z.object({ kind: z.literal("monthly"), day: dayOfMonth }),
  z.object({ kind: z.literal("monthly"), week: weekOfMonth, weekday }),
  z.object({ kind: z.literal("yearly") }),
  // Counts from the day the task was completed instead of its due date.
  z.object({
    kind: z.literal("periodically"),
    after: z.number().int().min(1).max(REPEAT_AFTER_MAX),
  }),
  z.object({ kind: z.literal("custom"), unit: z.literal("week"), every, days: weekdays }),
  z.object({ kind: z.literal("custom"), unit: z.literal("month"), every, day: dayOfMonth }),
]);

export type Repeat = z.infer<typeof repeatSchema>;
export type RepeatKind = (typeof REPEAT_KINDS)[number];
export type DayOfMonth = z.infer<typeof dayOfMonth>;
export type WeekOfMonth = z.infer<typeof weekOfMonth>;

const DAY = 24 * 60 * 60 * 1000;

// Calendar days without a time zone: midnight in UTC never skips or repeats an hour.
function parse(isoDate: string) {
  return new Date(`${isoDate}T00:00:00Z`);
}

function format(date: Date) {
  return date.toISOString().slice(0, 10);
}

function plusDays(isoDate: string, days: number) {
  return format(new Date(parse(isoDate).getTime() + days * DAY));
}

export function daysBetween(from: string, to: string) {
  return Math.round((parse(to).getTime() - parse(from).getTime()) / DAY);
}

export function shiftDay(isoDate: string | null, days: number) {
  if (isoDate === null) {
    return null;
  }
  return plusDays(isoDate, days);
}

export function weekdayOf(isoDate: string) {
  return (parse(isoDate).getUTCDay() + 6) % 7;
}

function lastDayOf(year: number, month: number) {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

// Which one of its weekday a day is in its month, such as the third Tuesday.
export function weekOfMonthOf(isoDate: string): WeekOfMonth {
  const week = Math.ceil(parse(isoDate).getUTCDate() / 7);
  if (week > 4) {
    return "last";
  }
  return week;
}

export function dayOfMonthOf(isoDate: string): DayOfMonth {
  const day = parse(isoDate).getUTCDate();
  if (day > 28) {
    return "last";
  }
  return day;
}

function nextInWeeks(from: string, days: number[], weeks: number) {
  const monday = plusDays(from, -weekdayOf(from));
  const left = days.filter((day) => day > weekdayOf(from));
  if (left.length > 0) {
    return plusDays(monday, Math.min(...left));
  }
  return plusDays(monday, weeks * 7 + Math.min(...days));
}

type MonthRule = { day: DayOfMonth } | { week: WeekOfMonth; weekday: number };

function dayInMonth(year: number, month: number, rule: MonthRule) {
  const last = lastDayOf(year, month);
  if ("day" in rule) {
    if (rule.day === "last") {
      return last;
    }
    return rule.day;
  }
  const firstWeekday = weekdayOf(format(new Date(Date.UTC(year, month, 1))));
  const first = 1 + ((rule.weekday - firstWeekday + 7) % 7);
  if (rule.week === "last") {
    return first + Math.floor((last - first) / 7) * 7;
  }
  return first + (rule.week - 1) * 7;
}

function nextInMonths(from: string, rule: MonthRule, months: number) {
  const date = parse(from);
  function inMonth(ahead: number) {
    const first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + ahead, 1));
    const [year, month] = [first.getUTCFullYear(), first.getUTCMonth()];
    return format(new Date(Date.UTC(year, month, dayInMonth(year, month, rule))));
  }
  const thisMonth = inMonth(0);
  if (thisMonth > from) {
    return thisMonth;
  }
  return inMonth(months);
}

function nextYear(from: string) {
  const date = parse(from);
  const [year, month] = [date.getUTCFullYear() + 1, date.getUTCMonth()];
  const day = Math.min(date.getUTCDate(), lastDayOf(year, month));
  return format(new Date(Date.UTC(year, month, day)));
}

// The day a repeating task is due again.
export function nextRepeat(repeat: Repeat, dueDate: string, completedOn: string) {
  if (repeat.kind === "daily") {
    return plusDays(dueDate, 1);
  }
  if (repeat.kind === "weekly") {
    return nextInWeeks(dueDate, repeat.days, 1);
  }
  if (repeat.kind === "monthly") {
    return nextInMonths(dueDate, repeat, 1);
  }
  if (repeat.kind === "yearly") {
    return nextYear(dueDate);
  }
  if (repeat.kind === "periodically") {
    return plusDays(completedOn, repeat.after);
  }
  if (repeat.unit === "week") {
    return nextInWeeks(dueDate, repeat.days, repeat.every);
  }
  return nextInMonths(dueDate, repeat, repeat.every);
}

// The days it comes back on, up to and including `until`; unknown ahead for "periodically".
export function repeatsUntil(repeat: Repeat, dueDate: string, until: string) {
  const days: string[] = [];
  if (repeat.kind === "periodically") {
    return days;
  }
  let day = nextRepeat(repeat, dueDate, dueDate);
  while (day <= until) {
    days.push(day);
    day = nextRepeat(repeat, day, day);
  }
  return days;
}
