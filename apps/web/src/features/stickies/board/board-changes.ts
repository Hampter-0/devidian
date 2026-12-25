import type {
  ChangeStickyBoardInput,
  Person,
  StickyBoard,
  StickyNote,
  StickyNoteChange,
  StickySection,
  StickySectionChange,
} from "@devidian/shared";

export type BoardChanges = Partial<ChangeStickyBoardInput>;

function changedNotes(notes: StickyNote[], changes: StickyNoteChange[], me: Person) {
  const next = new Map(notes.map((note) => [note.id, note]));
  for (const { removed, ...change } of changes) {
    const before = next.get(change.id);
    if (removed) {
      next.delete(change.id);
    } else if (before) {
      next.set(change.id, { ...before, ...change });
    } else if (change.x !== undefined && change.y !== undefined && change.color) {
      const { id, x, y, color, text = "", z = 0 } = change;
      next.set(id, { id, x, y, color, text, z, author: me, task: null });
    }
  }
  return [...next.values()];
}

function changedSections(sections: StickySection[], changes: StickySectionChange[]) {
  const next = new Map(sections.map((section) => [section.id, section]));
  for (const { removed, ...change } of changes) {
    const before = next.get(change.id);
    const { id, x, y, width, height, name = "" } = change;
    if (removed) {
      next.delete(id);
    } else if (before) {
      next.set(id, { ...before, ...change });
    } else if (x !== undefined && y !== undefined && width && height) {
      next.set(id, { id, x, y, width, height, name, actions: false });
    }
  }
  return [...next.values()];
}

// The board as it will be once the server knows of these changes.
export function withChanges(board: StickyBoard, changes: BoardChanges, me: Person): StickyBoard {
  return {
    ...board,
    notes: changedNotes(board.notes, changes.notes ?? [], me),
    sections: changedSections(board.sections, changes.sections ?? []),
  };
}

interface Change {
  id: string;
  removed?: boolean;
}

function undoing<Item extends { id: string }>(
  items: Item[],
  changes: Change[],
  all: (item: Item) => Partial<Item>,
) {
  return changes.map((change) => {
    const before = items.find(({ id }) => id === change.id);
    if (!before) {
      return { id: change.id, removed: true };
    }
    const fields = all(before);
    if (change.removed) {
      return { ...fields, id: change.id, removed: false };
    }
    const kept = Object.entries(fields).filter(([name]) => name in change);
    return { ...Object.fromEntries(kept), id: change.id };
  });
}

// What brings back how it was before.
export function inverseOf(board: StickyBoard, changes: BoardChanges): BoardChanges {
  return {
    notes: undoing(board.notes, changes.notes ?? [], ({ text, color, x, y, z }) => ({
      text,
      color,
      x,
      y,
      z,
    })),
    sections: undoing(board.sections, changes.sections ?? [], ({ name, x, y, width, height }) => ({
      name,
      x,
      y,
      width,
      height,
    })),
  };
}
