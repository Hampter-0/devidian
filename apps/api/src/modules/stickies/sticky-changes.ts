import { and, eq, lt, stickyBoard, stickyNote, stickySection } from "@devidian/db";
import type {
  ChangeStickyBoardInput,
  StickyNoteChange,
  StickySectionChange,
} from "@devidian/shared";
import type { Writer } from "../tasks/task-numbering.js";

// How long something that was removed can come back.
const KEPT_FOR = 24 * 60 * 60 * 1000;

function removal(removed: boolean | undefined, now: Date) {
  if (removed === undefined) {
    return {};
  }
  if (removed) {
    return { removedAt: now };
  }
  return { removedAt: null };
}

// Another change to something that isn't there anymore is dropped; so is an id of another board.
export async function saveChanges(
  tx: Writer,
  boardId: string,
  { notes, sections }: ChangeStickyBoardInput,
  userId: string,
  now: Date,
) {
  async function saveNote({ id, removed, ...fields }: StickyNoteChange) {
    const set = { ...fields, ...removal(removed, now), updatedAt: now };
    const changed = await tx
      .update(stickyNote)
      .set(set)
      .where(and(eq(stickyNote.id, id), eq(stickyNote.boardId, boardId)))
      .returning({ id: stickyNote.id });
    const { x, y, color } = fields;
    if (changed.length > 0 || removed || x === undefined || y === undefined || !color) {
      return;
    }
    await tx
      .insert(stickyNote)
      .values({ ...fields, x, y, color, id, boardId, authorId: userId })
      .onConflictDoNothing();
  }

  async function saveSection({ id, removed, ...fields }: StickySectionChange) {
    const set = { ...fields, ...removal(removed, now), updatedAt: now };
    const changed = await tx
      .update(stickySection)
      .set(set)
      .where(and(eq(stickySection.id, id), eq(stickySection.boardId, boardId)))
      .returning({ id: stickySection.id });
    const { x, y, width, height } = fields;
    const complete = x !== undefined && y !== undefined && width && height;
    if (changed.length > 0 || removed || !complete) {
      return;
    }
    await tx
      .insert(stickySection)
      .values({ ...fields, x, y, width, height, id, boardId })
      .onConflictDoNothing();
  }

  // Always in the same order, so two people who move the same things never wait for each other.
  const byId = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id);
  await tx.update(stickyBoard).set({ updatedAt: now }).where(eq(stickyBoard.id, boardId));
  for (const section of [...sections].sort(byId)) {
    await saveSection(section);
  }
  for (const note of [...notes].sort(byId)) {
    await saveNote(note);
  }
  const before = new Date(now.getTime() - KEPT_FOR);
  for (const table of [stickyNote, stickySection]) {
    await tx.delete(table).where(and(eq(table.boardId, boardId), lt(table.removedAt, before)));
  }
}
