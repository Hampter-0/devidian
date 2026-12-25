import type { meeting } from "@devidian/db";
import { repeatSchema, type Repeat } from "@devidian/shared";
import type { IcsMeeting } from "./ics.js";
import type { MeetingChange } from "./occurrences.js";

type MeetingRow = typeof meeting.$inferSelect;

export interface StoredMeeting extends Omit<MeetingRow, "repeat"> {
  repeat: Repeat | null;
  personIds: string[];
  teamIds: string[];
  changes: MeetingChange[];
}

interface Parts {
  people: { meetingId: string; userId: string }[];
  teams: { meetingId: string; teamId: string }[];
  changes: ({ meetingId: string } & MeetingChange)[];
}

export function toStored(row: MeetingRow, { people, teams, changes }: Parts): StoredMeeting {
  const isOwn = ({ meetingId }: { meetingId: string }) => meetingId === row.id;
  return {
    ...row,
    repeat: repeatSchema.nullable().parse(row.repeat),
    personIds: people.filter(isOwn).map(({ userId }) => userId),
    teamIds: teams.filter(isOwn).map(({ teamId }) => teamId),
    changes: changes.filter(isOwn).map(({ day, date, time }) => ({ day, date, time })),
  };
}

export function toIcsMeeting(stored: StoredMeeting, url: string): IcsMeeting {
  return { ...stored, url };
}
