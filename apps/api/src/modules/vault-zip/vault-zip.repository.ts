import { asc, eq, note, vaultFile, vaultFolder, type Database } from "@devidian/db";
import {
  canvasSchema,
  notePropertiesSchema,
  type Canvas,
  type NoteProperty,
} from "@devidian/shared";
import { inBatches } from "../project-templates/in-batches.js";

export interface WholeNote {
  id: string;
  folderId: string | null;
  title: string;
  content: string;
  properties: NoteProperty[];
  canvas: Canvas | null;
}

export interface NewContents {
  vaultId: string;
  userId: string;
  // A folder comes after the one it is in.
  folders: { id: string; parentId: string | null; name: string }[];
  notes: WholeNote[];
  files: { id: string; fileId: string; name: string }[];
}

export interface VaultZipRepository {
  notes: (vaultId: string) => Promise<WholeNote[]>;
  files: (vaultId: string) => Promise<{ id: string; fileId: string; name: string }[]>;
  add: (contents: NewContents) => Promise<void>;
}

export function createVaultZipRepository(db: Database): VaultZipRepository {
  return {
    notes: async (vaultId) => {
      const rows = await db
        .select({
          id: note.id,
          folderId: note.folderId,
          title: note.title,
          content: note.content,
          properties: note.properties,
          canvas: note.canvas,
        })
        .from(note)
        .where(eq(note.vaultId, vaultId))
        .orderBy(asc(note.title));
      return rows.map((row) => ({
        ...row,
        properties: notePropertiesSchema.parse(row.properties),
        canvas: canvasSchema.nullable().parse(row.canvas),
      }));
    },
    files: (vaultId) =>
      db
        .select({ id: vaultFile.id, fileId: vaultFile.fileId, name: vaultFile.name })
        .from(vaultFile)
        .where(eq(vaultFile.vaultId, vaultId))
        .orderBy(asc(vaultFile.createdAt)),
    add: ({ vaultId, userId, folders, notes, files }) =>
      db.transaction(async (tx) => {
        await inBatches(folders, (rows) =>
          tx.insert(vaultFolder).values(rows.map((row) => ({ ...row, vaultId }))),
        );
        await inBatches(files, (rows) =>
          tx.insert(vaultFile).values(rows.map((row) => ({ ...row, vaultId, authorId: userId }))),
        );
        await inBatches(notes, (rows) =>
          tx
            .insert(note)
            .values(
              rows.map((row) => ({ ...row, vaultId, createdById: userId, updatedById: userId })),
            ),
        );
      }),
  };
}
