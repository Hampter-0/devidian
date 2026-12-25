import {
  and,
  asc,
  eq,
  inArray,
  isNotNull,
  isNull,
  meeting,
  meetingPerson,
  meetingTeam,
  projectTeam,
} from "@devidian/db";
import { fillVariables, firstRepeat, repeatSchema, shiftDay } from "@devidian/shared";
import type { Writer } from "../tasks/task-numbering.js";
import type { Building } from "./build-project.js";
import type { TemplateContent } from "./template-content.js";

const DAY = 24 * 60 * 60 * 1000;

function daysBetween(from: string, to: string | null) {
  if (!to) {
    return null;
  }
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY);
}

function lastDay(startDate: string, days: number | null) {
  if (days === null) {
    return null;
  }
  return shiftDay(startDate, days);
}

// The meetings that come back; one that happens once has had its day.
export async function readMeetings(
  tx: Writer,
  projectId: string,
): Promise<TemplateContent["meetings"]> {
  const rows = await tx
    .select()
    .from(meeting)
    .where(
      and(eq(meeting.projectId, projectId), isNull(meeting.cancelledAt), isNotNull(meeting.repeat)),
    )
    .orderBy(asc(meeting.createdAt));
  const ids = rows.map(({ id }) => id);
  const people = await tx.select().from(meetingPerson).where(inArray(meetingPerson.meetingId, ids));
  const teams = await tx.select().from(meetingTeam).where(inArray(meetingTeam.meetingId, ids));
  return rows.map((row) => ({
    title: row.title,
    description: row.description,
    location: row.location,
    startTime: row.startTime,
    minutes: row.minutes,
    timezone: row.timezone,
    repeat: repeatSchema.parse(row.repeat),
    days: daysBetween(row.startDate, row.untilDate),
    everyone: row.everyone,
    personIds: people.filter(({ meetingId }) => meetingId === row.id).map(({ userId }) => userId),
    teamIds: teams.filter(({ meetingId }) => meetingId === row.id).map(({ teamId }) => teamId),
  }));
}

export async function writeMeetings(building: Building) {
  const { tx, projectId, actorId, content, people, words } = building;
  const linked = await tx
    .select({ id: projectTeam.teamId })
    .from(projectTeam)
    .where(eq(projectTeam.projectId, projectId));
  const known = new Set(linked.map(({ id }) => id));
  // A copy of a project without any dates has no first day.
  const from = building.startDate || new Date().toISOString().slice(0, 10);
  for (const { days, personIds, teamIds, ...found } of content.meetings) {
    const startDate = firstRepeat(found.repeat, from);
    const id = crypto.randomUUID();
    const invitedIds = personIds.filter((one) => people.has(one));
    const invitedTeams = teamIds.filter((one) => known.has(one));
    // Nobody of them is in the new project, so it is for who is.
    const everyone = found.everyone || invitedIds.length + invitedTeams.length === 0;
    await tx.insert(meeting).values({
      ...found,
      id,
      projectId,
      everyone,
      startDate,
      title: fillVariables(found.title, words),
      description: fillVariables(found.description, words),
      location: fillVariables(found.location, words),
      untilDate: lastDay(startDate, days),
      createdById: actorId,
    });
    if (invitedIds.length > 0) {
      const rows = invitedIds.map((userId) => ({ meetingId: id, userId }));
      await tx.insert(meetingPerson).values(rows);
    }
    if (invitedTeams.length > 0) {
      const rows = invitedTeams.map((teamId) => ({ meetingId: id, teamId }));
      await tx.insert(meetingTeam).values(rows);
    }
  }
}
