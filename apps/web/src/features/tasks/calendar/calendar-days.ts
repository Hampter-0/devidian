import { addDays, parseIsoDate, toIsoDate } from "../../../lib/iso-date.js";
import { isWeekend } from "../../../lib/work-days.js";
import { weekStart } from "../task-dates.js";

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function monthOf(day: string) {
  return `${day.slice(0, 7)}-01`;
}

export function plusMonths(month: string, by: number) {
  const date = parseIsoDate(month);
  return toIsoDate(new Date(date.getFullYear(), date.getMonth() + by, 1));
}

export function monthLabel(day: string) {
  return parseIsoDate(day).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

export function longDay(day: string) {
  return parseIsoDate(day).toLocaleDateString("en-GB", { dateStyle: "long" });
}

// "24", or "1 January" where a new month starts.
export function dayLabel(day: string, month: "long" | "short") {
  const date = parseIsoDate(day);
  if (date.getDate() === 1) {
    return date.toLocaleDateString("en-GB", { day: "numeric", month });
  }
  return String(date.getDate());
}

export function daysOfWeek(monday: string, weekends: boolean) {
  const days = WEEKDAYS.map((_, index) => addDays(monday, index));
  return days.filter((day) => weekends || !isWeekend(day));
}

export function weeksFrom(monday: string, count: number) {
  return Array.from({ length: count }, (_, index) => addDays(monday, index * 7));
}

// The month a week counts for is the one it ends in.
export function monthOfWeek(monday: string) {
  return monthOf(addDays(monday, 6));
}

// Where the month view starts for today: a week earlier, unless that shows last month's name.
export function firstWeekFor(today: string) {
  const week = weekStart(today);
  const before = addDays(week, -7);
  if (monthOfWeek(before) === monthOf(today)) {
    return before;
  }
  return week;
}
