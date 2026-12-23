import { daysBetween, type Sprint, type TaskSprint } from "@devidian/shared";
import { addDays } from "../../../lib/iso-date.js";
import { rangeLabel } from "../../../lib/due-date.js";
import { NO_DATES } from "../dates/date-changes.js";

export const WEEK_CHOICES = [1, 2, 3, 4].map((weeks) => ({
  value: weeks,
  label: weeksLabel(weeks),
}));

function weeksLabel(weeks: number) {
  if (weeks === 1) {
    return "1 week";
  }
  return `${String(weeks)} weeks`;
}

export interface SprintDays {
  startDate: string;
  endDate: string;
}

export function endAfter(startDate: string, weeks: number) {
  return addDays(startDate, weeks * 7 - 1);
}

// The whole weeks it takes, or 0 when it isn't a round number of them.
export function weeksOf({ startDate, endDate }: SprintDays) {
  const days = daysBetween(startDate, endDate) + 1;
  if (days % 7 !== 0) {
    return 0;
  }
  return days / 7;
}

function daysOf({ startDate, endDate }: Sprint): SprintDays[] {
  if (!startDate || !endDate) {
    return [];
  }
  return [{ startDate, endDate }];
}

// A new sprint follows the last one and takes as long.
export function suggestedDays(sprints: Sprint[], today: string): SprintDays {
  const last = sprints
    .flatMap(daysOf)
    .sort((a, b) => a.endDate.localeCompare(b.endDate))
    .at(-1);
  if (!last) {
    return { startDate: today, endDate: endAfter(today, 2) };
  }
  const next = addDays(last.endDate, 1);
  const startDate = [next, today].sort()[1] ?? today;
  return { startDate, endDate: addDays(startDate, daysBetween(last.startDate, last.endDate)) };
}

export function daysLabel(sprint: TaskSprint, today: string) {
  return rangeLabel({ ...NO_DATES, startDate: sprint.startDate, dueDate: sprint.endDate }, today);
}

// How long an active sprint still takes.
export function timeLeft({ endDate }: TaskSprint, today: string) {
  const days = daysBetween(today, endDate ?? today);
  if (days < 0) {
    return "Overdue";
  }
  if (days === 0) {
    return "Last day";
  }
  if (days === 1) {
    return "1 day left";
  }
  return `${String(days)} days left`;
}
