import type { TaskFilter } from "@devidian/shared";
import type { DayRange, DueRange } from "./view-settings.js";

export const COMPLETION_CHOICES: { value: TaskFilter; label: string }[] = [
  { value: "incomplete", label: "Incomplete tasks" },
  { value: "completed", label: "Completed tasks" },
  { value: "all", label: "All tasks" },
];

export const DUE_CHOICES: { value: DueRange; label: string }[] = [
  { value: "overdue", label: "Overdue" },
  { value: "today", label: "Today" },
  { value: "this-week", label: "This week" },
  { value: "next-week", label: "Next week" },
  { value: "later", label: "Later" },
  { value: "none", label: "No due date" },
];

export const START_CHOICES: { value: DueRange; label: string }[] = [
  { value: "overdue", label: "In the past" },
  ...DUE_CHOICES.filter(({ value }) => value !== "overdue" && value !== "none"),
  { value: "none", label: "No start date" },
];

export const DAY_CHOICES: { value: DayRange; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "week", label: "In the last week" },
  { value: "month", label: "In the last month" },
];

export const SPRINT_CHOICES = [
  { value: "current", label: "Current sprint" },
  { value: "none", label: "Backlog" },
];

export function choiceLabel<T extends string>(choices: { value: T; label: string }[], value: T) {
  return choices.find((choice) => choice.value === value)?.label ?? value;
}
