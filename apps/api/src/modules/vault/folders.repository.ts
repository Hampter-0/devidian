import { and, asc, eq, sql, vault, vaultFolder, type Database } from "@devidian/db";
import type { CreateFolderInput, Folder, UpdateFolderInput } from "@devidian/shared";

export type VaultHome =
  { ownerId: string } | { projectId: string } | { teamId: string } | { isCompany: true };

export interface FoldersRepository {
  // The id of the vault, which is made when it isn't there yet.
  openVault: (home: VaultHome) => Promise<string>;
  list: (vaultId: string) => Promise<Folder[]>;
  create: (vaultId: string, input: CreateFolderInput) => Promise<Folder | undefined>;
  update: (vaultId: string, id: string, input: UpdateFolderInput) => Promise<Folder | undefined>;
  // Takes everything in it along.
  remove: (vaultId: string, id: string) => Promise<boolean>;
}

const columns = { id: vaultFolder.id, name: vaultFolder.name, parentId: vaultFolder.parentId };

function isHome(home: VaultHome) {
  if ("ownerId" in home) {
    return eq(vault.ownerId, home.ownerId);
  }
  if ("teamId" in home) {
    return eq(vault.teamId, home.teamId);
  }
  if ("isCompany" in home) {
    return eq(vault.isCompany, true);
  }
  return eq(vault.projectId, home.projectId);
}

export function createFoldersRepository(db: Database): FoldersRepository {
  const inVault = (vaultId: string, id: string) =>
    and(eq(vaultFolder.vaultId, vaultId), eq(vaultFolder.id, id));

  async function find(home: VaultHome) {
    const [row] = await db.select({ id: vault.id }).from(vault).where(isHome(home));
    return row?.id;
  }

  return {
    openVault: async (home) => {
      const existing = await find(home);
      if (existing) {
        return existing;
      }
      await db.insert(vault).values(home).onConflictDoNothing();
      const made = await find(home);
      if (!made) {
        throw new Error("Could not make the vault");
      }
      return made;
    },
    list: (vaultId) =>
      db
        .select(columns)
        .from(vaultFolder)
        .where(eq(vaultFolder.vaultId, vaultId))
        .orderBy(sql`lower(${vaultFolder.name})`, asc(vaultFolder.createdAt)),
    create: async (vaultId, input) => {
      const [row] = await db
        .insert(vaultFolder)
        .values({ vaultId, ...input })
        .returning(columns);
      return row;
    },
    update: async (vaultId, id, input) => {
      const [row] = await db
        .update(vaultFolder)
        .set({ ...input, updatedAt: new Date() })
        .where(inVault(vaultId, id))
        .returning(columns);
      return row;
    },
    remove: async (vaultId, id) => {
      const removed = await db
        .delete(vaultFolder)
        .where(inVault(vaultId, id))
        .returning({ id: vaultFolder.id });
      return removed.length > 0;
    },
  };
}
