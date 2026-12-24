import { and, asc, eq, sql, vaultFolder, type Database } from "@devidian/db";
import type { CreateFolderInput, UpdateFolderInput } from "@devidian/shared";
import type { StoredFolder } from "./vault-view.js";

export interface FoldersRepository {
  list: (vaultId: string) => Promise<StoredFolder[]>;
  create: (vaultId: string, input: CreateFolderInput) => Promise<StoredFolder | undefined>;
  update: (
    vaultId: string,
    id: string,
    input: UpdateFolderInput,
  ) => Promise<StoredFolder | undefined>;
  // Takes everything in it along.
  remove: (vaultId: string, id: string) => Promise<boolean>;
}

const columns = { id: vaultFolder.id, name: vaultFolder.name, parentId: vaultFolder.parentId };

export function createFoldersRepository(db: Database): FoldersRepository {
  const inVault = (vaultId: string, id: string) =>
    and(eq(vaultFolder.vaultId, vaultId), eq(vaultFolder.id, id));

  return {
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
