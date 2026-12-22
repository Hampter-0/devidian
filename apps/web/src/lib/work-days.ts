import { addDays, parseIsoDate } from "./iso-date.js";

export function isWeekend(isoDate: string) {
  const day = parseIsoDate(isoDate).getDay();
  return day === 0 || day === 6;
}

// How many working days there are from one day up to and including the other.
export function workDays(from: string, until: string) {
  let count = 0;
  for (let day = from; day <= until; day = addDays(day, 1)) {
    count += Number(!isWeekend(day));
  }
  return count;
}

// The day that makes a span of so many working days, counting on from `day` or back from it.
export function spanFrom(day: string, days: number, direction: 1 | -1) {
  let end = day;
  let left = days - Number(!isWeekend(day));
  while (left > 0) {
    end = addDays(end, direction);
    left -= Number(!isWeekend(end));
  }
  return end;
}
