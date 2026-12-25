import { momentIn } from "../notifications/clock.js";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const YEARS_AHEAD = 5;

function offsetOf(timezone: string, at: number) {
  const local = new Date(at).toLocaleString("sv-SE", { timeZone: timezone }).replace(" ", "T");
  return (Date.parse(`${local}Z`) - Math.floor(at / 1000) * 1000) / 60_000;
}

function written(minutes: number) {
  const size = Math.abs(minutes);
  const sign = { true: "-", false: "+" }[String(minutes < 0) as "true" | "false"];
  const two = (value: number) => String(value).padStart(2, "0");
  return `${sign}${two(Math.floor(size / 60))}${two(size % 60)}`;
}

// The minute the clock changes between two moments that differ.
function changeBetween(timezone: string, from: number, to: number) {
  let [low, high] = [from, to];
  const before = offsetOf(timezone, from);
  while (high - low > 60_000) {
    const middle = Math.floor((low + high) / 2 / 60_000) * 60_000;
    if (offsetOf(timezone, middle) === before) {
      low = middle;
    } else {
      high = middle;
    }
  }
  return high;
}

function part(before: number, after: number, at: number) {
  const name = { true: "DAYLIGHT", false: "STANDARD" }[String(after > before) as "true" | "false"];
  const local = new Date(at + before * 60_000).toISOString().slice(0, 19).replace(/[-:]/g, "");
  return [
    `BEGIN:${name}`,
    `DTSTART:${local}`,
    `TZOFFSETFROM:${written(before)}`,
    `TZOFFSETTO:${written(after)}`,
    `END:${name}`,
  ];
}

// Tells a calendar that doesn't know the time zone by its name when its clock changes.
export function timezoneLines(timezone: string, startDate: string, now: Date) {
  const start = momentIn(timezone, startDate, "00:00").getTime() - 370 * DAY;
  const end = Math.max(now.getTime(), start) + YEARS_AHEAD * 366 * DAY;
  const first = offsetOf(timezone, start);
  const lines = ["BEGIN:VTIMEZONE", `TZID:${timezone}`, ...part(first, first, start)];
  let offset = first;
  for (let at = start; at < end; at += 7 * DAY) {
    const next = offsetOf(timezone, at + 7 * DAY);
    if (next !== offset) {
      lines.push(...part(offset, next, changeBetween(timezone, at, at + 7 * DAY)));
      offset = next;
    }
  }
  return [...lines, "END:VTIMEZONE"];
}
