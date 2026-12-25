import { meetingDays, shiftDay, type Occurrence, type Repeat } from "@devidian/shared";
import { momentIn } from "../notifications/clock.js";

export interface MeetingChange {
  day: string;
  // Both null when it is called off.
  date: string | null;
  time: string | null;
}

export interface MeetingTimes {
  id: string;
  startDate: string;
  startTime: string;
  minutes: number;
  timezone: string;
  repeat: Repeat | null;
  untilDate: string | null;
  changes: MeetingChange[];
}

const MINUTE = 60_000;

function occurrenceOn(meeting: MeetingTimes, day: string): Occurrence | undefined {
  const change = meeting.changes.find((one) => one.day === day);
  if (change && (!change.date || !change.time)) {
    return undefined;
  }
  const date = change?.date ?? day;
  const starts = momentIn(meeting.timezone, date, change?.time ?? meeting.startTime);
  return {
    meetingId: meeting.id,
    day,
    startsAt: starts.toISOString(),
    endsAt: new Date(starts.getTime() + meeting.minutes * MINUTE).toISOString(),
    moved: change !== undefined,
  };
}

// Every time it happens between these days, those that moved into them too.
export function occurrencesOf(meeting: MeetingTimes, from: string, to: string): Occurrence[] {
  const planned = meetingDays(meeting, from, to);
  const moved = meeting.changes.flatMap(({ day, date }) => {
    if (!date || date < from || date > to || planned.includes(day)) {
      return [];
    }
    return [day];
  });
  const left = new Set(
    meeting.changes
      .filter(({ date }) => date !== null && (date < from || date > to))
      .map(({ day }) => day),
  );
  return [...planned, ...moved]
    .filter((day) => !left.has(day))
    .flatMap((day) => occurrenceOn(meeting, day) ?? []);
}

const YEAR = 366;

// When it is over for good; undefined for one that goes on.
export function endOf(meeting: MeetingTimes) {
  if (meeting.repeat && !meeting.untilDate) {
    return undefined;
  }
  const last = meeting.untilDate ?? meeting.startDate;
  const until = shiftDay(last, YEAR) ?? last;
  const ends = occurrencesOf(meeting, meeting.startDate, until).map(({ endsAt }) => endsAt);
  return new Date(ends.sort().at(-1) ?? `${last}T23:59:59Z`);
}
