import type { Occurrence } from "@devidian/shared";

export function browserTimezone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

// The day and time a moment is there; Swedish writes them as 2026-12-24 09:30.
export function placeOf(moment: string, timezone: string) {
  const local = new Date(moment).toLocaleString("sv-SE", { timeZone: timezone });
  return { day: local.slice(0, 10), time: local.slice(11, 16) };
}

export interface AgendaDay {
  day: string;
  occurrences: Occurrence[];
}

// Under each other by day, on the clock of who looks.
export function agendaOf(occurrences: Occurrence[], timezone: string): AgendaDay[] {
  const days = new Map<string, Occurrence[]>();
  for (const occurrence of occurrences) {
    const { day } = placeOf(occurrence.startsAt, timezone);
    days.set(day, [...(days.get(day) ?? []), occurrence]);
  }
  return [...days].map(([day, list]) => ({ day, occurrences: list }));
}

export function lengthLabel(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const left = minutes % 60;
  return [hours > 0 && `${String(hours)} h`, left > 0 && `${String(left)} min`]
    .filter(Boolean)
    .join(" ");
}
