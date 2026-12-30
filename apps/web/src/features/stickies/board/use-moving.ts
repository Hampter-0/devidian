import {
  isInSection,
  type StickyBoard,
  type StickyNoteChange,
  type StickySection,
} from "@devidian/shared";
import type { NodeChangeset } from "@xyflow/react";
import { useState } from "react";
import type { BoardNode, Moving } from "./board-nodes.js";
import { topOf, type Place } from "./note-places.js";
import type { BoardState } from "./use-board.js";

// Every note that moves along when these things move to a new place.
function movedAlong(board: StickyBoard, places: Map<string, Place>): Moving {
  const moving: Moving = Object.fromEntries(places);
  for (const section of board.sections) {
    const to = places.get(section.id);
    if (!to) {
      continue;
    }
    const along = board.notes.filter((note) => !places.has(note.id) && isInSection(note, section));
    for (const { id, x, y } of along) {
      moving[id] = { x: x + to.x - section.x, y: y + to.y - section.y };
    }
  }
  return moving;
}

function savedPlaces(board: StickyBoard, moving: Moving) {
  let top = topOf(board.notes);
  const notes: StickyNoteChange[] = [];
  for (const { id } of [...board.notes].sort((a, b) => a.z - b.z)) {
    if (moving[id]) {
      notes.push({ id, ...moving[id], z: top });
      top += 1;
    }
  }
  const sections = board.sections
    .filter(({ id }) => moving[id])
    .map(({ id }) => ({ id, ...moving[id] }));
  return { notes, sections };
}

// What is selected on the board, and where things are while you drag them.
export function useMoving({ board, change }: BoardState) {
  const [moving, setMoving] = useState<Moving>({});
  const [selected, setSelected] = useState(new Set<string>());

  function handleSelection(changes: NodeChangeset<BoardNode>) {
    const picks = changes.getByType("select");
    if (picks.length === 0) {
      return;
    }
    setSelected((before) => {
      const next = new Set(before);
      picks.filter((one) => one.selected).forEach(({ id }) => next.add(id));
      picks.filter((one) => !one.selected).forEach(({ id }) => next.delete(id));
      return next;
    });
  }

  function handleMoves(changes: NodeChangeset<BoardNode>) {
    // Resizing moves things too, but without saying whether they are being dragged.
    const moves = changes.getByType("position").filter((one) => one.dragging !== undefined);
    const places = new Map<string, Place>();
    let dragging = false;
    for (const move of moves) {
      if (move.position) {
        places.set(move.id, move.position);
        dragging ||= move.dragging ?? false;
      }
    }
    if (places.size === 0) {
      return;
    }
    const next = movedAlong(board, places);
    if (dragging) {
      setMoving(next);
      return;
    }
    setMoving({});
    change(savedPlaces(board, next));
  }

  return {
    moving,
    selected,
    select: (ids: string[]) => {
      setSelected(new Set(ids));
    },
    onNodesChange: (changes: NodeChangeset<BoardNode>) => {
      handleSelection(changes);
      handleMoves(changes);
    },
    onResize: (id: string, size: Partial<StickySection>) => {
      setMoving({ [id]: size });
    },
    onResizeEnd: (id: string, size: Partial<StickySection>) => {
      setMoving({});
      change({ sections: [{ id, ...size }] });
    },
  };
}
