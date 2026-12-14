import { inArray, team, user, type Database } from "@devidian/db";

export type DatabaseWriter = Pick<Database, "select" | "insert" | "delete">;

export interface AccessIds {
  memberIds: string[];
  teamIds: string[];
}

async function existingUsers(db: DatabaseWriter, ids: string[]) {
  if (ids.length === 0) {
    return [];
  }
  const rows = await db.select({ id: user.id }).from(user).where(inArray(user.id, ids));
  return rows.map((row) => row.id);
}

async function existingTeams(db: DatabaseWriter, ids: string[]) {
  if (ids.length === 0) {
    return [];
  }
  const rows = await db.select({ id: team.id }).from(team).where(inArray(team.id, ids));
  return rows.map((row) => row.id);
}

// Drops ids of users or teams that were deleted in the meantime.
export async function existingIds(db: DatabaseWriter, ids: AccessIds): Promise<AccessIds> {
  const [memberIds, teamIds] = await Promise.all([
    existingUsers(db, [...new Set(ids.memberIds)]),
    existingTeams(db, [...new Set(ids.teamIds)]),
  ]);
  return { memberIds, teamIds };
}
