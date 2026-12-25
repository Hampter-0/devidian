import { asc, eq, note, vault, vaultFile, vaultFolder } from "@devidian/db";
import {
  attachmentIdsIn,
  canvasFileIds,
  canvasSchema,
  notePropertiesSchema,
} from "@devidian/shared";
import type { Writer } from "../tasks/task-numbering.js";
import type { TemplateContent } from "./template-content.js";

type VaultContent = Pick<TemplateContent, "folders" | "notes" | "settings">;

// Undefined for a project whose vault was never opened.
export async function readVault(tx: Writer, projectId: string) {
  const [home] = await tx.select().from(vault).where(eq(vault.projectId, projectId));
  if (!home) {
    return undefined;
  }
  const { templatesFolderId, dailyFolderId, dailyTemplateId } = home;
  const notes = await tx
    .select({
      id: note.id,
      folderId: note.folderId,
      title: note.title,
      content: note.content,
      properties: note.properties,
      canvas: note.canvas,
    })
    .from(note)
    .where(eq(note.vaultId, home.id))
    .orderBy(asc(note.createdAt));
  const content: VaultContent = {
    folders: await tx
      .select({ id: vaultFolder.id, parentId: vaultFolder.parentId, name: vaultFolder.name })
      .from(vaultFolder)
      .where(eq(vaultFolder.vaultId, home.id)),
    notes: notes.map((row) => ({
      ...row,
      properties: notePropertiesSchema.parse(row.properties),
      canvas: canvasSchema.nullable().parse(row.canvas),
    })),
    settings: { templatesFolderId, dailyFolderId, dailyTemplateId },
  };
  const shown = new Set(
    content.notes.flatMap((row) => [...attachmentIdsIn(row.content), ...canvasFileIds(row.canvas)]),
  );
  const files = await tx
    .select({ sourceId: vaultFile.id, fileId: vaultFile.fileId, name: vaultFile.name })
    .from(vaultFile)
    .where(eq(vaultFile.vaultId, home.id));
  return { content, files: files.filter(({ sourceId }) => shown.has(sourceId)) };
}
