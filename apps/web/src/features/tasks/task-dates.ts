import { addDays, parseIsoDate, toIsoDate } from "../../lib/iso-date.js";
import type { DayRange, DueRange } from "./view-settings.js";

const PAST_DAYS = { week: 7, month: 30 };

// Monday of the week the day falls in.
export function weekStart(isoDate: string) {
  const sinceMonday = (parseIsoDate(isoDate).getDay() + 6) % 7;
  return addDays(isoDate, -sinceMonday);
}

export function dueRangeOf(dueDate: string | null, today: string): DueRange {
  if (dueDate === null) {
    return "none";
  }
  if (dueDate < today) {
    return "overdue";
  }
  if (dueDate === today) {
    return "today";
  }
  const nextWeek = addDays(weekStart(today), 7);
  if (dueDate < nextWeek) {
    return "this-week";
  }
  if (dueDate < addDays(nextWeek, 7)) {
    return "next-week";
  }
  return "later";
}

// "Due this week" includes today, like a week planner would.
export function isDueIn(dueDate: string | null, range: DueRange, today: string) {
  const actual = dueRangeOf(dueDate, today);
  if (range === "this-week") {
    return actual === "today" || actual === "this-week";
  }
  return actual === range;
}

export function isWithin(timestamp: string | null, range: DayRange, today: string) {
  if (timestamp === null) {
    return false;
  }
  const day = toIsoDate(new Date(timestamp));
  if (range === "today") {
    return day === today;
  }
  if (range === "yesterday") {
    return day === addDays(today, -1);
  }
  return day > addDays(today, -PAST_DAYS[range]) && day <= today;
}
