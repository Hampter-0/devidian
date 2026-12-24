import {
  and,
  eq,
  inArray,
  or,
  sql,
  team,
  teamMember,
  user,
  vaultShare,
  type Database,
} from "@devidian/db";
import type { Share, ShareLevel } from "@devidian/shared";
import type { Grant } from "./vault-room.js";

export interface ShareRow extends Omit<Share, "via"> {
  folderId: string | null;
  noteId: string | null;
}

export interface NewShare extends Grant {
  vaultId: string;
  userId: string | null;
  teamId: string | null;
  createdById: string;
}

export interface SharesRepository {
  // What someone gets themself or through a team.
  grantsFor: (vaultId: string, userId: string) => Promise<Grant[]>;
  vaultsFor: (userId: string) => Promise<string[]>;
  list: (vaultId: string) => Promise<ShareRow[]>;
  // Gives who already has it the new level.
  put: (shares: NewShare[]) => Promise<void>;
  setLevel: (vaultId: string, id: string, level: ShareLevel) => Promise<boolean>;
  remove: (vaultId: string, id: string) => Promise<boolean>;
}

export function createSharesRepository(db: Database): SharesRepository {
  const inVault = (vaultId: string, id: string) =>
    and(eq(vaultShare.vaultId, vaultId), eq(vaultShare.id, id));

  function isFor(userId: string) {
    const teams = db
      .select({ id: teamMember.teamId })
      .from(teamMember)
      .where(eq(teamMember.userId, userId));
    return or(eq(vaultShare.userId, userId), inArray(vaultShare.teamId, teams));
  }

  return {
    grantsFor: (vaultId, userId) =>
      db
        .select({
          folderId: vaultShare.folderId,
          noteId: vaultShare.noteId,
          level: vaultShare.level,
        })
        .from(vaultShare)
        .where(and(eq(vaultShare.vaultId, vaultId), isFor(userId))),
    vaultsFor: async (userId) => {
      const rows = await db
        .selectDistinct({ id: vaultShare.vaultId })
        .from(vaultShare)
        .where(isFor(userId));
      return rows.map(({ id }) => id);
    },
    list: (vaultId) =>
      db
        .select({
          id: vaultShare.id,
          folderId: vaultShare.folderId,
          noteId: vaultShare.noteId,
          level: vaultShare.level,
          person: { id: user.id, name: user.name, image: user.image },
          team: { id: team.id, name: team.name },
        })
        .from(vaultShare)
        .leftJoin(user, eq(user.id, vaultShare.userId))
        .leftJoin(team, eq(team.id, vaultShare.teamId))
        .where(eq(vaultShare.vaultId, vaultId))
        .orderBy(sql`lower(coalesce(${team.name}, ${user.name}))`),
    put: async (shares) => {
      await db
        .insert(vaultShare)
        .values(shares)
        .onConflictDoUpdate({
          target: [
            vaultShare.vaultId,
            vaultShare.folderId,
            vaultShare.noteId,
            vaultShare.userId,
            vaultShare.teamId,
          ],
          set: { level: sql`excluded.level`, updatedAt: new Date() },
        });
    },
    setLevel: async (vaultId, id, level) => {
      const changed = await db
        .update(vaultShare)
        .set({ level, updatedAt: new Date() })
        .where(inVault(vaultId, id))
        .returning({ id: vaultShare.id });
      return changed.length > 0;
    },
    remove: async (vaultId, id) => {
      const removed = await db
        .delete(vaultShare)
        .where(inVault(vaultId, id))
        .returning({ id: vaultShare.id });
      return removed.length > 0;
    },
  };
}
