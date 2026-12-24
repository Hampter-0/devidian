import { eq, project, team, user, vault, type Database } from "@devidian/db";
import type { VaultHome } from "@devidian/shared";

export type HomeKey =
  { ownerId: string } | { projectId: string } | { teamId: string } | { isCompany: true };

export interface HomesRepository {
  // The id of the vault, which is made when it isn't there yet.
  open: (key: HomeKey) => Promise<string>;
  find: (vaultId: string) => Promise<VaultHome | undefined>;
}

function isHome(key: HomeKey) {
  if ("ownerId" in key) {
    return eq(vault.ownerId, key.ownerId);
  }
  if ("teamId" in key) {
    return eq(vault.teamId, key.teamId);
  }
  if ("isCompany" in key) {
    return eq(vault.isCompany, true);
  }
  return eq(vault.projectId, key.projectId);
}

export function createHomesRepository(db: Database): HomesRepository {
  async function idOf(key: HomeKey) {
    const [row] = await db.select({ id: vault.id }).from(vault).where(isHome(key));
    return row?.id;
  }

  return {
    open: async (key) => {
      const existing = await idOf(key);
      if (existing) {
        return existing;
      }
      await db.insert(vault).values(key).onConflictDoNothing();
      const made = await idOf(key);
      if (!made) {
        throw new Error("Could not make the vault");
      }
      return made;
    },
    find: async (vaultId) => {
      const [row] = await db
        .select({
          owner: { id: user.id, name: user.name },
          project: { id: project.key, name: project.name },
          team: { id: team.id, name: team.name },
        })
        .from(vault)
        .leftJoin(user, eq(user.id, vault.ownerId))
        .leftJoin(project, eq(project.id, vault.projectId))
        .leftJoin(team, eq(team.id, vault.teamId))
        .where(eq(vault.id, vaultId));
      if (!row) {
        return undefined;
      }
      if (row.owner) {
        return { kind: "own", ...row.owner };
      }
      if (row.project) {
        return { kind: "project", ...row.project };
      }
      if (row.team) {
        return { kind: "team", ...row.team };
      }
      return { kind: "company", id: null, name: "Workspace" };
    },
  };
}
