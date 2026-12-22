import type { TaskDates } from "@devidian/shared";
import { addDays, parseIsoDate } from "./iso-date.js";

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
  return plainDate(dueDate, today);
}

// "17 Dec", with the year when it is another one.
export function plainDate(isoDate: string, today: string) {
  const date = parseIsoDate(isoDate);
  if (date.getFullYear() === parseIsoDate(today).getFullYear()) {
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  }
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function isPlain(label: string) {
  return /^\d/.test(label);
}

// "17 – 21 Dec" when both are in the same month, and one day when they are the same.
export function rangeLabel(dates: TaskDates, today: string) {
  const { startDate, dueDate } = dates;
  const start = startDate && dueLabel(startDate, today);
  const due = dueDate && dueLabel(dueDate, today);
  const [startTime, dueTime] = [dates.startTime ?? "", dates.dueTime ?? ""];
  if (!start || !due) {
    return `${start ?? due ?? ""} ${startTime}${dueTime}`.trim();
  }
  const until = `${due} ${dueTime}`.trim();
  if (startDate === dueDate && startTime) {
    return [`${start} ${startTime}`, dueTime].filter(Boolean).join(" – ");
  }
  if (startDate === dueDate) {
    return until;
  }
  const sameMonth = startDate.slice(0, 7) === dueDate.slice(0, 7);
  if (sameMonth && !startTime && isPlain(start) && isPlain(due)) {
    return `${String(Number(startDate.slice(8)))} – ${until}`;
  }
  return `${start} ${startTime}`.trim() + ` – ${until}`;
}

function clockNow() {
  return new Date().toTimeString().slice(0, 5);
}

export function dueTone(
  dueDate: string,
  today: string,
  dueTime: string | null = null,
  now = clockNow(),
): DueTone {
  if (dueDate < today || (dueDate === today && dueTime !== null && dueTime < now)) {
    return "overdue";
  }
  if (dueDate <= addDays(today, 1)) {
    return "soon";
  }
  return "later";
}
