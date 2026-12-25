import {
  and,
  asc,
  eq,
  inArray,
  isNull,
  lt,
  meeting,
  meetingChange,
  meetingPerson,
  meetingTeam,
  ne,
  project,
  projectMember,
  projectTeam,
  sql,
  teamMember,
  user,
  type Database,
  type SQL,
} from "@devidian/db";
import type { SaveMeetingInput } from "@devidian/shared";
import type { Writer } from "../tasks/task-numbering.js";
import type { ProjectPerson } from "./invited.js";
import { toStored, type StoredMeeting } from "./meeting-rows.js";
import type { MeetingChange } from "./occurrences.js";

export interface MeetingWithProject extends StoredMeeting {
  projectKey: string;
  projectName: string;
}

export interface MeetingsRepository {
  list: (projectId: string) => Promise<StoredMeeting[]>;
  find: (projectId: string, id: string) => Promise<StoredMeeting | undefined>;
  // Of projects in use; those that were called off too, when asked for.
  everywhere: (withCancelled: boolean) => Promise<MeetingWithProject[]>;
  // Who can be at the meetings of these projects, by project.
  people: (projectIds: string[]) => Promise<Map<string, ProjectPerson[]>>;
  create: (projectId: string, input: SaveMeetingInput, userId: string) => Promise<string>;
  // Exceptions go when the days or time they are about change.
  update: (id: string, input: SaveMeetingInput, keepsDays: boolean) => Promise<void>;
  cancel: (id: string, now: Date) => Promise<void>;
  change: (id: string, change: MeetingChange) => Promise<void>;
  restore: (id: string, day: string) => Promise<void>;
  // Removes what was called off before then.
  cleanUp: (before: Date) => Promise<void>;
}

function rowFrom({ personIds: _people, teamIds: _teams, ...input }: SaveMeetingInput) {
  return input;
}

export function createMeetingsRepository(db: Database): MeetingsRepository {
  async function withParts<Row extends typeof meeting.$inferSelect>(rows: Row[]) {
    if (rows.length === 0) {
      return [];
    }
    const ids = rows.map(({ id }) => id);
    const [people, teams, changes] = await Promise.all([
      db.select().from(meetingPerson).where(inArray(meetingPerson.meetingId, ids)),
      db.select().from(meetingTeam).where(inArray(meetingTeam.meetingId, ids)),
      db
        .select()
        .from(meetingChange)
        .where(inArray(meetingChange.meetingId, ids))
        .orderBy(asc(meetingChange.day)),
    ]);
    return rows.map((row) => ({ ...row, ...toStored(row, { people, teams, changes }) }));
  }

  const select = async (where: SQL | undefined) =>
    withParts(await db.select().from(meeting).where(where).orderBy(asc(meeting.createdAt)));

  async function invite(tx: Writer, meetingId: string, { personIds, teamIds }: SaveMeetingInput) {
    await tx.delete(meetingPerson).where(eq(meetingPerson.meetingId, meetingId));
    await tx.delete(meetingTeam).where(eq(meetingTeam.meetingId, meetingId));
    if (personIds.length > 0) {
      const rows = [...new Set(personIds)].map((userId) => ({ meetingId, userId }));
      await tx.insert(meetingPerson).values(rows);
    }
    if (teamIds.length > 0) {
      const rows = [...new Set(teamIds)].map((teamId) => ({ meetingId, teamId }));
      await tx.insert(meetingTeam).values(rows);
    }
  }

  const changed = () => ({ sequence: sql`${meeting.sequence} + 1`, updatedAt: new Date() });

  return {
    list: (projectId) => select(and(eq(meeting.projectId, projectId), isNull(meeting.cancelledAt))),
    find: async (projectId, id) =>
      (
        await select(
          and(eq(meeting.projectId, projectId), eq(meeting.id, id), isNull(meeting.cancelledAt)),
        )
      )[0],
    everywhere: async (withCancelled) => {
      const inUse = [isNull(project.archivedAt)];
      if (!withCancelled) {
        inUse.push(isNull(meeting.cancelledAt));
      }
      const rows = await db
        .select({ meeting, projectKey: project.key, projectName: project.name })
        .from(meeting)
        .innerJoin(project, eq(project.id, meeting.projectId))
        .where(and(...inUse));
      const projects = new Map(rows.map((row) => [row.meeting.id, row]));
      return (await withParts(rows.map((row) => row.meeting))).map((stored) => ({
        ...stored,
        projectKey: projects.get(stored.id)?.projectKey ?? "",
        projectName: projects.get(stored.id)?.projectName ?? "",
      }));
    },
    people: async (projectIds) => {
      const person = { id: user.id, name: user.name, image: user.image };
      const isMember = ne(user.role, "guest");
      const [direct, throughTeam] = await Promise.all([
        db
          .select({ projectId: projectMember.projectId, person })
          .from(projectMember)
          .innerJoin(user, eq(user.id, projectMember.userId))
          .where(and(inArray(projectMember.projectId, projectIds), isMember)),
        db
          .select({ projectId: projectTeam.projectId, teamId: projectTeam.teamId, person })
          .from(projectTeam)
          .innerJoin(teamMember, eq(teamMember.teamId, projectTeam.teamId))
          .innerJoin(user, eq(user.id, teamMember.userId))
          .where(and(inArray(projectTeam.projectId, projectIds), isMember)),
      ]);
      return new Map(
        projectIds.map((projectId) => {
          const found = new Map<string, ProjectPerson>();
          for (const row of [...direct, ...throughTeam].filter(
            (one) => one.projectId === projectId,
          )) {
            const known = found.get(row.person.id) ?? { ...row.person, teamIds: [] };
            if ("teamId" in row && typeof row.teamId === "string") {
              known.teamIds.push(row.teamId);
            }
            found.set(row.person.id, known);
          }
          return [projectId, [...found.values()].sort((a, b) => a.name.localeCompare(b.name))];
        }),
      );
    },
    create: (projectId, input, userId) =>
      db.transaction(async (tx) => {
        const [made] = await tx
          .insert(meeting)
          .values({ ...rowFrom(input), projectId, createdById: userId })
          .returning({ id: meeting.id });
        if (!made) {
          throw new Error("Could not make the meeting");
        }
        await invite(tx, made.id, input);
        return made.id;
      }),
    update: (id, input, keepsDays) =>
      db.transaction(async (tx) => {
        await tx
          .update(meeting)
          .set({ ...rowFrom(input), ...changed() })
          .where(eq(meeting.id, id));
        await invite(tx, id, input);
        if (!keepsDays) {
          await tx.delete(meetingChange).where(eq(meetingChange.meetingId, id));
        }
      }),
    cancel: async (id, now) => {
      await db
        .update(meeting)
        .set({ ...changed(), cancelledAt: now })
        .where(eq(meeting.id, id));
    },
    change: (id, { day, date, time }) =>
      db.transaction(async (tx) => {
        await tx
          .insert(meetingChange)
          .values({ meetingId: id, day, date, time })
          .onConflictDoUpdate({
            target: [meetingChange.meetingId, meetingChange.day],
            set: { date, time },
          });
        await tx.update(meeting).set(changed()).where(eq(meeting.id, id));
      }),
    restore: (id, day) =>
      db.transaction(async (tx) => {
        await tx
          .delete(meetingChange)
          .where(and(eq(meetingChange.meetingId, id), eq(meetingChange.day, day)));
        await tx.update(meeting).set(changed()).where(eq(meeting.id, id));
      }),
    cleanUp: async (before) => {
      await db.delete(meeting).where(lt(meeting.cancelledAt, before));
    },
  };
}
