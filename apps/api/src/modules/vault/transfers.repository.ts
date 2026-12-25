import {
  and,
  eq,
  inArray,
  note,
  noteVersion,
  notification,
  or,
  vault,
  vaultFile,
  vaultFolder,
  vaultShare,
  type Database,
} from "@devidian/db";
import {
  attachmentIdsIn,
  canvasFileIds,
  canvasSchema,
  withAttachmentIds,
  withCanvasFileIds,
} from "@devidian/shared";
import { inBatches } from "../project-templates/in-batches.js";
import type { Writer } from "../tasks/task-numbering.js";
import { textsFor } from "./transfer-texts.js";

export interface Transfer {
  from: string;
  to: string;
  // Where it goes in the other vault.
  folderId: string | null;
  // What goes along, starting with the folder itself; none for a single note.
  folderIds: string[];
  noteIds: string[];
  userId: string;
}

export interface TransfersRepository {
  // Everything keeps its id, so comments and links by address stay.
  move: (transfer: Transfer) => Promise<void>;
  // The id of the copy.
  copy: (transfer: Transfer) => Promise<string>;
}

// The notes as they will be in the other vault, which gets the files in them too.
async function readNotes(tx: Writer, { from, to, noteIds, userId }: Transfer) {
  const found = await tx
    .select()
    .from(note)
    .where(and(eq(note.vaultId, from), inArray(note.id, noteIds)))
    .orderBy(note.createdAt, note.id)
    .for("update");
  const rows = found.map((row) => ({ ...row, canvas: canvasSchema.nullable().parse(row.canvas) }));
  const there = await tx.select({ title: note.title }).from(note).where(eq(note.vaultId, to));
  const texts = textsFor(
    rows,
    there.map(({ title }) => title),
  );
  const shown = [
    ...new Set(
      rows.flatMap(({ content, canvas }) => [
        ...attachmentIdsIn(content),
        ...canvasFileIds(canvas),
      ]),
    ),
  ];
  const files = await tx
    .select({ id: vaultFile.id, fileId: vaultFile.fileId, name: vaultFile.name })
    .from(vaultFile)
    .where(and(eq(vaultFile.vaultId, from), inArray(vaultFile.id, shown)));
  const newIds = new Map(files.map(({ id }) => [id, crypto.randomUUID()]));
  await inBatches(files, (batch) =>
    tx.insert(vaultFile).values(
      batch.map(({ id, fileId, name }) => ({
        id: newIds.get(id),
        vaultId: to,
        fileId,
        name,
        authorId: userId,
      })),
    ),
  );
  return rows.map((row) => {
    const { title, content } = texts.get(row.id) ?? row;
    return {
      ...row,
      title,
      content: withAttachmentIds(content, newIds),
      canvas: row.canvas && withCanvasFileIds(row.canvas, newIds),
      before: row,
    };
  });
}

// What pointed at it in the old vault: who it was shared with there, and its settings.
async function letGo(tx: Writer, { from, folderIds, noteIds }: Transfer) {
  await tx
    .delete(vaultShare)
    .where(
      and(
        eq(vaultShare.vaultId, from),
        or(inArray(vaultShare.folderId, folderIds), inArray(vaultShare.noteId, noteIds)),
      ),
    );
  const [home] = await tx.select().from(vault).where(eq(vault.id, from));
  if (!home) {
    return;
  }
  const gone = new Set([...folderIds, ...noteIds]);
  const kept = (id: string | null) => {
    if (id && gone.has(id)) {
      return null;
    }
    return id;
  };
  await tx
    .update(vault)
    .set({
      templatesFolderId: kept(home.templatesFolderId),
      dailyFolderId: kept(home.dailyFolderId),
      dailyTemplateId: kept(home.dailyTemplateId),
    })
    .where(eq(vault.id, from));
}

export function createTransfersRepository(db: Database): TransfersRepository {
  return {
    move: (transfer) =>
      db.transaction(async (tx) => {
        const { to, folderId, folderIds, noteIds } = transfer;
        const [root] = folderIds;
        const notes = await readNotes(tx, transfer);
        await tx.update(vaultFolder).set({ vaultId: to }).where(inArray(vaultFolder.id, folderIds));
        if (root) {
          await tx.update(vaultFolder).set({ parentId: folderId }).where(eq(vaultFolder.id, root));
        }
        for (const { id, title, content, canvas, version, before, ...row } of notes) {
          let next = version;
          if (content !== before.content) {
            next += 1;
          }
          let place = folderId;
          if (root) {
            place = row.folderId;
          }
          await tx
            .update(note)
            .set({
              vaultId: to,
              folderId: place,
              title,
              content,
              canvas,
              version: next,
              updatedAt: row.updatedAt,
            })
            .where(eq(note.id, id));
        }
        // Older versions can have things in them that were never meant for the other vault.
        await tx.delete(noteVersion).where(inArray(noteVersion.noteId, noteIds));
        await letGo(tx, transfer);
        // Who can open it there still finds it in their inbox.
        await tx
          .update(notification)
          .set({ vaultId: to })
          .where(
            or(inArray(notification.folderId, folderIds), inArray(notification.noteId, noteIds)),
          );
      }),
    copy: (transfer) =>
      db.transaction(async (tx) => {
        const { from, to, folderId, folderIds, userId } = transfer;
        const notes = await readNotes(tx, transfer);
        const folders = await tx
          .select()
          .from(vaultFolder)
          .where(and(eq(vaultFolder.vaultId, from), inArray(vaultFolder.id, folderIds)));
        const ids = new Map(
          [...folders, ...notes].map(({ id }) => [id, crypto.randomUUID() as string]),
        );
        // What it is in goes along, or it is what was copied.
        const placeOf = (id: string | null) => ids.get(id ?? "") ?? folderId;
        if (folders.length > 0) {
          await tx.insert(vaultFolder).values(
            folders.map(({ id, parentId, name }) => ({
              id: ids.get(id),
              vaultId: to,
              parentId: placeOf(parentId),
              name,
            })),
          );
        }
        await inBatches(notes, (batch) =>
          tx.insert(note).values(
            batch.map(({ id, title, content, properties, canvas, folderId: place }) => ({
              id: ids.get(id),
              vaultId: to,
              folderId: placeOf(place),
              title,
              content,
              properties,
              canvas,
              createdById: userId,
              updatedById: userId,
            })),
          ),
        );
        return ids.get(folderIds[0] ?? transfer.noteIds[0] ?? "") ?? "";
      }),
  };
}
