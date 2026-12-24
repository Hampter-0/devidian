import {
  and,
  eq,
  isNotNull,
  isNull,
  lt,
  note,
  project,
  sql,
  storedFile,
  vault,
  vaultFile,
  type Database,
} from "@devidian/db";

interface NewVaultFile {
  vaultId: string;
  fileId: string;
  authorId: string;
  name: string;
}

export interface VaultFileRow {
  vaultId: string;
  fileId: string;
  name: string;
  size: number;
  // The one place that is set tells whose vault it is in; none is the company's.
  ownerId: string | null;
  projectKey: string | null;
  teamId: string | null;
}

export interface VaultFilesRepository {
  add: (file: NewVaultFile) => Promise<string>;
  find: (id: string) => Promise<VaultFileRow | undefined>;
  // Notes which files no note shows any more, and which are back.
  markUnused: (now: Date) => Promise<void>;
  removeUnused: (since: Date) => Promise<void>;
}

export function createVaultFilesRepository(db: Database): VaultFilesRepository {
  const isShown = sql`exists (
    select 1 from ${note}
    where ${note.vaultId} = ${vaultFile.vaultId}
      and position(${vaultFile.id}::text in ${note.content}) > 0
  )`;

  return {
    add: async (file) => {
      const [row] = await db.insert(vaultFile).values(file).returning({ id: vaultFile.id });
      if (!row) {
        throw new Error("Could not add the file");
      }
      return row.id;
    },
    find: async (id) => {
      const [row] = await db
        .select({
          vaultId: vaultFile.vaultId,
          fileId: vaultFile.fileId,
          name: vaultFile.name,
          size: storedFile.size,
          ownerId: vault.ownerId,
          projectKey: project.key,
          teamId: vault.teamId,
        })
        .from(vaultFile)
        .innerJoin(storedFile, eq(storedFile.id, vaultFile.fileId))
        .innerJoin(vault, eq(vault.id, vaultFile.vaultId))
        .leftJoin(project, eq(project.id, vault.projectId))
        .where(eq(vaultFile.id, id));
      return row;
    },
    markUnused: async (now) => {
      await db
        .update(vaultFile)
        .set({ unusedSince: null })
        .where(and(isNotNull(vaultFile.unusedSince), isShown));
      await db
        .update(vaultFile)
        .set({ unusedSince: now })
        .where(and(isNull(vaultFile.unusedSince), sql`not ${isShown}`));
    },
    removeUnused: async (since) => {
      await db.delete(vaultFile).where(and(lt(vaultFile.unusedSince, since), sql`not ${isShown}`));
    },
  };
}
