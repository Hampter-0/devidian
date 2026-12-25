import { STICKY_SIZE, type StickyBoard } from "@devidian/shared";
import type { ReactFlowInstance } from "@xyflow/react";
import { useMemo } from "react";
import type { BoardNode } from "./board-nodes.js";
import type { Area } from "./use-board-actions.js";

// Leaves room for the bars that lie over the board.
export const FIT = {
  padding: { top: "24px", right: "72px", bottom: "84px", left: "24px" },
  maxZoom: 1,
} as const;

// Any smaller and you can't read a note anymore.
const READABLE = 0.4;
const SMALL_SCREEN = 0.5;
const CLOSE_BY = 0.9;
const EDGE = 16;

export function useBoardCamera(flow: ReactFlowInstance<BoardNode>) {
  return useMemo(() => {
    async function showAll({ sections, notes }: StickyBoard) {
      await flow.fitView(FIT);
      const all = [...sections, ...notes];
      if (all.length === 0 || flow.getZoom() >= READABLE) {
        return;
      }
      // Too much for this screen, so begin at the top left.
      const left = Math.min(...all.map(({ x }) => x));
      const top = Math.min(...all.map(({ y }) => y));
      const zoom = SMALL_SCREEN;
      await flow.setViewport({ zoom, x: EDGE - left * zoom, y: EDGE - top * zoom });
    }

    function lookAt({ x, y, width, height }: Area) {
      const middle = { x: x + width / 2, y: y + height / 2 };
      const isNote = width === STICKY_SIZE;
      if (isNote && flow.getZoom() >= SMALL_SCREEN) {
        return;
      }
      if (isNote) {
        void flow.setCenter(middle.x, middle.y, { zoom: CLOSE_BY, duration: 200 });
        return;
      }
      void flow.setCenter(middle.x, middle.y, { zoom: flow.getZoom(), duration: 200 });
    }

    return {
      lookAt,
      start: (board: StickyBoard, noteId: string | undefined) => {
        const note = board.notes.find(({ id }) => id === noteId);
        if (note) {
          void flow.setCenter(note.x + STICKY_SIZE / 2, note.y + STICKY_SIZE / 2, { zoom: 1 });
          return;
        }
        void showAll(board);
      },
    };
  }, [flow]);
}
