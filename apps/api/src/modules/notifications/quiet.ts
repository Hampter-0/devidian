import { weekdayOf, type QuietHours } from "@devidian/shared";

function betweenHours({ from, until }: QuietHours, time: string) {
  if (from <= until) {
    return time >= from && time < until;
  }
  return time >= from || time < until;
}

export function isQuiet(quiet: QuietHours, { day, time }: { day: string; time: string }) {
  if (quiet.daysOff.includes(weekdayOf(day))) {
    return true;
  }
  return quiet.hours && betweenHours(quiet, time);
}
