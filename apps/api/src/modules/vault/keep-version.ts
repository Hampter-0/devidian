import { and, desc, eq, note, noteVersion } from "@devidian/db";
import type { Writer } from "../tasks/task-numbering.js";

type NoteRow = typeof note.$inferSelect;

// Someone who goes on writing makes a new version this often.
const STRETCH = 10 * 60 * 1000;

function hasSomething({ content, canvas }: NoteRow) {
  const nodes = (canvas as { nodes?: unknown[] } | null)?.nodes ?? [];
  return content.trim() !== "" || nodes.length > 0;
}

// Locks the note for a change; undefined when it isn't there as expected.
export async function lockNote(tx: Writer, vaultId: string, id: string) {
  const [row] = await tx
    .select()
    .from(note)
    .where(and(eq(note.vaultId, vaultId), eq(note.id, id)))
    .for("update");
  return row;
}

// Keeps the note as it is, right before a change.
export async function addVersion(tx: Writer, row: NoteRow, now: Date) {
  if (!hasSomething(row)) {
    return;
  }
  await tx.insert(noteVersion).values({
    noteId: row.id,
    content: row.content,
    canvas: row.canvas,
    authorId: row.updatedById,
    savedAt: row.updatedAt,
    keptAt: now,
  });
}

// The same, but only when someone else goes on with it, or after a stretch of writing.
export async function keepVersion(tx: Writer, row: NoteRow, userId: string, now = new Date()) {
  const [last] = await tx
    .select({ keptAt: noteVersion.keptAt })
    .from(noteVersion)
    .where(eq(noteVersion.noteId, row.id))
    .orderBy(desc(noteVersion.keptAt))
    .limit(1);
  const since = last?.keptAt ?? row.createdAt;
  const isNew = row.updatedById !== userId || now.getTime() - since.getTime() > STRETCH;
  if (isNew) {
    await addVersion(tx, row, now);
  }
}
