import {
  and,
  eq,
  isNotNull,
  isNull,
  lt,
  note,
  noteVersion,
  sql,
  storedFile,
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
  id: string;
  fileId: string;
  name: string;
  size: number;
  authorId: string | null;
}

export interface VaultFilesRepository {
  add: (file: NewVaultFile) => Promise<string>;
  find: (id: string) => Promise<VaultFileRow | undefined>;
  // The notes that show the file.
  shownIn: (file: VaultFileRow) => Promise<{ id: string; folderId: string | null }[]>;
  // Notes which files no note shows any more, and which are back.
  markUnused: (now: Date) => Promise<void>;
  removeUnused: (since: Date) => Promise<void>;
}

export function createVaultFilesRepository(db: Database): VaultFilesRepository {
  const isShown = sql`(exists (
    select 1 from ${note}
    where ${note.vaultId} = ${vaultFile.vaultId}
      and position(${vaultFile.id}::text in ${note.content}) > 0
  ) or exists (
    select 1 from ${noteVersion}
    inner join ${note} on ${note.id} = ${noteVersion.noteId}
    where ${note.vaultId} = ${vaultFile.vaultId}
      and position(${vaultFile.id}::text in ${noteVersion.content}) > 0
  ))`;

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
          id: vaultFile.id,
          vaultId: vaultFile.vaultId,
          fileId: vaultFile.fileId,
          name: vaultFile.name,
          size: storedFile.size,
          authorId: vaultFile.authorId,
        })
        .from(vaultFile)
        .innerJoin(storedFile, eq(storedFile.id, vaultFile.fileId))
        .where(eq(vaultFile.id, id));
      return row;
    },
    shownIn: ({ id, vaultId }) =>
      db
        .select({ id: note.id, folderId: note.folderId })
        .from(note)
        .where(and(eq(note.vaultId, vaultId), sql`position(${id}::text in ${note.content}) > 0`)),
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
