import { and, asc, eq, inArray, sql, team, teamMember, user, type Database } from "@devidian/db";
import type { Team } from "@devidian/shared";

export interface TeamsRepository {
  list: () => Promise<Team[]>;
  find: (id: string) => Promise<Team | undefined>;
  hasMember: (id: string, userId: string) => Promise<boolean>;
  findIdByName: (name: string) => Promise<string | undefined>;
  create: (name: string) => Promise<string>;
  rename: (id: string, name: string) => Promise<void>;
  remove: (id: string) => Promise<boolean>;
  setMembers: (id: string, userIds: string[]) => Promise<void>;
  addUserToTeams: (userId: string, teamIds: string[]) => Promise<void>;
  existingIds: (teamIds: string[]) => Promise<string[]>;
}

export function createTeamsRepository(db: Database): TeamsRepository {
  async function list(where?: ReturnType<typeof eq>) {
    const teams = await db
      .select({ id: team.id, name: team.name })
      .from(team)
      .where(where)
      .orderBy(asc(team.name));
    if (teams.length === 0) {
      return [];
    }
    const members = await db
      .select({ teamId: teamMember.teamId, userId: teamMember.userId })
      .from(teamMember)
      .where(
        inArray(
          teamMember.teamId,
          teams.map((t) => t.id),
        ),
      )
      .orderBy(asc(teamMember.createdAt));
    return teams.map((t) => ({
      ...t,
      memberIds: members.filter((m) => m.teamId === t.id).map((m) => m.userId),
    }));
  }

  async function existingUserIds(userIds: string[]) {
    if (userIds.length === 0) {
      return [];
    }
    const rows = await db.select({ id: user.id }).from(user).where(inArray(user.id, userIds));
    return rows.map((row) => row.id);
  }

  return {
    list: () => list(),
    find: async (id) => (await list(eq(team.id, id)))[0],
    hasMember: async (id, userId) => {
      const rows = await db
        .select({ id: teamMember.userId })
        .from(teamMember)
        .where(and(eq(teamMember.teamId, id), eq(teamMember.userId, userId)));
      return rows.length > 0;
    },
    findIdByName: async (name) => {
      const [row] = await db
        .select({ id: team.id })
        .from(team)
        .where(sql`lower(${team.name}) = lower(${name})`);
      return row?.id;
    },
    create: async (name) => {
      const [row] = await db.insert(team).values({ name }).returning({ id: team.id });
      if (!row) {
        throw new Error("Team was not saved");
      }
      return row.id;
    },
    rename: async (id, name) => {
      await db.update(team).set({ name, updatedAt: new Date() }).where(eq(team.id, id));
    },
    remove: async (id) => {
      const rows = await db.delete(team).where(eq(team.id, id)).returning({ id: team.id });
      return rows.length > 0;
    },
    setMembers: async (id, userIds) => {
      const valid = await existingUserIds([...new Set(userIds)]);
      await db.transaction(async (tx) => {
        await tx.delete(teamMember).where(eq(teamMember.teamId, id));
        if (valid.length > 0) {
          await tx.insert(teamMember).values(valid.map((userId) => ({ teamId: id, userId })));
        }
      });
    },
    addUserToTeams: async (userId, teamIds) => {
      if (teamIds.length === 0) {
        return;
      }
      await db
        .insert(teamMember)
        .values(teamIds.map((teamId) => ({ teamId, userId })))
        .onConflictDoNothing();
    },
    existingIds: async (teamIds) => {
      if (teamIds.length === 0) {
        return [];
      }
      const rows = await db.select({ id: team.id }).from(team).where(inArray(team.id, teamIds));
      return rows.map((row) => row.id);
    },
  };
}
