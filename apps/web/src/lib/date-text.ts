import { addDays, parseIsoDate, toIsoDate } from "./iso-date.js";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

// "2026-12-18" as people type it: 18/12/26.
export function shortDate(isoDate: string) {
  const [year = "", month = "", day = ""] = isoDate.split("-");
  return `${day}/${month}/${year.slice(2)}`;
}

function monthNumber(text: string) {
  const named = MONTHS.indexOf(text.slice(0, 3).toLowerCase());
  if (named >= 0) {
    return named + 1;
  }
  return Number(text);
}

function yearNumber(text: string | undefined, today: string) {
  if (!text) {
    return parseIsoDate(today).getFullYear();
  }
  const year = Number(text);
  if (year < 100) {
    return 2000 + year;
  }
  return year;
}

// Reads what someone typed as a day: 18/12/26, 18-12, 18 dec, today or tomorrow.
export function parseDateText(text: string, today: string) {
  const typed = text.trim().toLowerCase();
  const named: Record<string, string> = { today, tomorrow: addDays(today, 1) };
  if (named[typed]) {
    return named[typed];
  }
  const parts = /^(\d{1,2})[\s/.-]+(\d{1,2}|[a-z]{3,9})(?:[\s/.-]+(\d{2}|\d{4}))?$/.exec(typed);
  if (!parts) {
    return undefined;
  }
  const [day, month] = [Number(parts[1]), monthNumber(parts[2] ?? "")];
  const date = new Date(yearNumber(parts[3], today), month - 1, day);
  // 31/02 would otherwise become a day in March.
  if (date.getMonth() !== month - 1 || date.getDate() !== day) {
    return undefined;
  }
  return toIsoDate(date);
}

// Reads 9, 930, 9:30, 17.00 or 5pm as a time on the clock.
export function parseTimeText(text: string) {
  const parts = /^(\d{1,2})[:.]?(\d{2})?\s*(am|pm)?$/.exec(text.trim().toLowerCase());
  if (!parts) {
    return undefined;
  }
  const [minutes, half] = [Number(parts[2] ?? 0), parts[3]];
  let hours = Number(parts[1]);
  if (half) {
    hours = (hours % 12) + 12 * Number(half === "pm");
  }
  if (hours > 23 || minutes > 59) {
    return undefined;
  }
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}
