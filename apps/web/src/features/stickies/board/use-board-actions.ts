import { STICKY_SIZE, type StickyNoteChange, type StickySection } from "@devidian/shared";
import { freePlace, topOf, type Place } from "./note-places.js";
import type { BoardState } from "./use-board.js";
import type { useMoving } from "./use-moving.js";

const SECTION = { width: 640, height: 720 };
const SECTION_GAP = 40;
const NEXT_TO = 24;

// To the right of the last one, or in the middle of what you see.
function sectionPlace(sections: StickySection[], middle: Place): Place {
  const [first, ...others] = sections;
  if (!first) {
    return { x: middle.x - SECTION.width / 2, y: middle.y - SECTION.height / 2 };
  }
  const right = (one: StickySection) => one.x + one.width;
  const last = others.reduce((found, one) => {
    if (right(one) > right(found)) {
      return one;
    }
    return found;
  }, first);
  return { x: right(last) + SECTION_GAP, y: last.y };
}

export interface Area extends Place {
  width: number;
  height: number;
}

interface ActionsInput {
  state: BoardState;
  moving: ReturnType<typeof useMoving>;
  onEdit: (id: string | undefined) => void;
  // Brings something new into view.
  onLook: (at: Area) => void;
}

// Everything you can do on the board besides dragging.
export function useBoardActions({ state, moving, onEdit, onLook }: ActionsInput) {
  const { board, change, changeQuietly, remember } = state;
  const { selected, select } = moving;
  const chosen = board.notes.filter(({ id }) => selected.has(id));

  function editAt(id: string, { x, y }: Place) {
    onEdit(id);
    select([id]);
    onLook({ x, y, width: STICKY_SIZE, height: STICKY_SIZE });
  }

  return {
    chosen,
    edit: (id: string) => {
      const note = board.notes.find((one) => one.id === id);
      if (note) {
        editAt(id, note);
      }
    },
    // Around this point.
    addNote: (color: string, middle: Place) => {
      const corner = { x: middle.x - STICKY_SIZE / 2, y: middle.y - STICKY_SIZE / 2 };
      const id = crypto.randomUUID();
      const place = freePlace(board.notes, corner);
      change({ notes: [{ id, ...place, color, text: "", z: topOf(board.notes) }] });
      editAt(id, place);
    },
    addSection: (middle: Place) => {
      const id = crypto.randomUUID();
      const place = sectionPlace(board.sections, middle);
      change({ sections: [{ id, ...place, ...SECTION, name: "" }] });
      select([id]);
      onLook({ ...place, ...SECTION });
    },
    typed: (id: string, text: string) => {
      changeQuietly({ notes: [{ id, text }] });
    },
    // A new note is one step to undo, with its text; one that stays empty goes away.
    typedAll: (id: string, before: string, text: string, alone: boolean) => {
      onEdit(undefined);
      if (!text.trim() && !before) {
        if (alone) {
          changeQuietly({ notes: [{ id, removed: true }] });
        }
        return;
      }
      if (before && text !== before) {
        remember({ notes: [{ id, text: before }] });
      }
    },
    color: (color: string) => {
      change({ notes: chosen.map(({ id }) => ({ id, color })) });
    },
    remove: () => {
      const gone = (list: { id: string }[]) =>
        list.filter(({ id }) => selected.has(id)).map(({ id }) => ({ id, removed: true }));
      const changes = { notes: gone(board.notes), sections: gone(board.sections) };
      if (changes.notes.length + changes.sections.length > 0) {
        change(changes);
        select([]);
      }
    },
    duplicate: () => {
      const top = topOf(board.notes);
      const copies = chosen.map(
        ({ text, color, x, y }, index): StickyNoteChange & { id: string } => {
          const id = crypto.randomUUID();
          return { id, text, color, x: x + NEXT_TO, y: y + NEXT_TO, z: top + index };
        },
      );
      if (copies.length > 0) {
        change({ notes: copies });
        select(copies.map(({ id }) => id));
      }
    },
    selectAll: () => {
      select([...board.notes, ...board.sections].map(({ id }) => id));
    },
  };
}

export type BoardActions = ReturnType<typeof useBoardActions>;
