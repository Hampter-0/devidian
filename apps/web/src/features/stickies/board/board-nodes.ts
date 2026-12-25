import {
  STICKY_SIZE,
  type StickyBoard,
  type StickyNote,
  type StickySection,
} from "@devidian/shared";
import type { Node } from "@xyflow/react";

export type NoteNode = Node<{ note: StickyNote }, "note">;
export type SectionNode = Node<{ section: StickySection; openNotes: string[] }, "section">;
export type BoardNode = NoteNode | SectionNode;

// Without this, a selection box takes along everything on the board.
const NO_HANDLES: [] = [];

// Where something is while it is being dragged or resized.
export type Moving = Partial<Record<string, Partial<Omit<StickySection, "id" | "name">>>>;

interface NodesInput {
  board: StickyBoard;
  moving: Moving;
  selected: Set<string>;
  notesIn: (section: StickySection) => StickyNote[];
}

export function nodesOf({ board, moving, selected, notesIn }: NodesInput): BoardNode[] {
  const sections = board.sections.map((section): SectionNode => {
    const { x, y, width, height } = { ...section, ...moving[section.id] };
    const open = notesIn(section).filter((note) => !note.task && note.text.trim());
    return {
      id: section.id,
      type: "section",
      position: { x, y },
      width,
      height,
      zIndex: 0,
      handles: NO_HANDLES,
      // A box drawn inside a section is for its notes; the section itself is picked by its bar.
      selectable: false,
      selected: selected.has(section.id),
      dragHandle: ".section-grip",
      // Only its bar can be grabbed, so you can still select notes that lie on it.
      style: { pointerEvents: "none" },
      data: { section, openNotes: open.map(({ id }) => id) },
    };
  });
  const notes = [...board.notes]
    .sort((a, b) => a.z - b.z)
    .map((note, index): NoteNode => {
      const { x, y } = { ...note, ...moving[note.id] };
      let zIndex = index + 1;
      if (moving[note.id]) {
        zIndex += board.notes.length;
      }
      return {
        id: note.id,
        type: "note",
        position: { x, y },
        width: STICKY_SIZE,
        height: STICKY_SIZE,
        zIndex,
        handles: NO_HANDLES,
        selected: selected.has(note.id),
        data: { note },
      };
    });
  return [...sections, ...notes];
}
