import { addDays, parseIsoDate } from "../../lib/iso-date.js";

export type DueTone = "overdue" | "soon" | "later";

export function dueLabel(dueDate: string, today: string) {
  const names: Record<string, string> = {
    [addDays(today, -1)]: "Yesterday",
    [today]: "Today",
    [addDays(today, 1)]: "Tomorrow",
  };
  const name = names[dueDate];
  if (name) {
    return name;
  }
  const date = parseIsoDate(dueDate);
  if (date.getFullYear() === parseIsoDate(today).getFullYear()) {
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  }
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function dueTone(dueDate: string, today: string): DueTone {
  if (dueDate < today) {
    return "overdue";
  }
  if (dueDate <= addDays(today, 1)) {
    return "soon";
  }
  return "later";
}
