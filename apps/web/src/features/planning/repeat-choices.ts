import {
  dayOfMonthOf,
  describeRepeat,
  weekdayOf,
  weekOfMonthOf,
  type Repeat,
} from "@devidian/shared";

const WORKDAYS = [0, 1, 2, 3, 4];

// The usual ways to come back for something that starts on this day.
export function usualRepeats(day: string): Repeat[] {
  const weekday = weekdayOf(day);
  return [
    { kind: "daily" },
    { kind: "weekly", days: WORKDAYS },
    { kind: "weekly", days: [weekday] },
    { kind: "custom", unit: "week", every: 2, days: [weekday] },
    { kind: "monthly", day: dayOfMonthOf(day) },
    { kind: "monthly", week: weekOfMonthOf(day), weekday },
    { kind: "yearly" },
  ];
}

const isSame = (one: Repeat, other: Repeat) => describeRepeat(one) === describeRepeat(other);

// Its place in the usual ones, "never" or "custom".
export function choiceOf(repeat: Repeat | null, day: string) {
  if (!repeat) {
    return "never";
  }
  const index = usualRepeats(day).findIndex((usual) => isSame(usual, repeat));
  if (index === -1) {
    return "custom";
  }
  return String(index);
}

// To start changing from: every week on the days it was on.
export function toCustom(repeat: Repeat | null, day: string): Repeat {
  if (repeat?.kind === "custom") {
    return repeat;
  }
  let days = [weekdayOf(day)];
  if (repeat?.kind === "weekly") {
    ({ days } = repeat);
  }
  return { kind: "custom", unit: "week", every: 1, days };
}

export function withUnit(every: number, unit: string, day: string): Repeat {
  if (unit === "month") {
    return { kind: "custom", unit, every, day: dayOfMonthOf(day) };
  }
  return { kind: "custom", unit: "week", every, days: [weekdayOf(day)] };
}

// The same rule for another first day, where it goes by that day.
export function movedAlong(repeat: Repeat | null, from: string, to: string): Repeat | null {
  const choice = choiceOf(repeat, from);
  if (choice === "never" || choice === "custom") {
    return repeat;
  }
  return usualRepeats(to)[Number(choice)] ?? repeat;
}
