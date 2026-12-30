import { STICKY_SIZE, type StickyBoard } from "@devidian/shared";
import type { ReactFlowInstance } from "@xyflow/react";
import { useMemo, type RefObject } from "react";
import type { BoardNode } from "./board-nodes.js";
import type { Place } from "./note-places.js";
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
// The one to add notes with, at the bottom.
const BAR = 84;

export function useBoardCamera(
  flow: ReactFlowInstance<BoardNode>,
  root: RefObject<HTMLElement | null>,
) {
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

    // Moves no more than it takes to see the whole note.
    function show({ x, y }: Place) {
      const { clientWidth: width = 0, clientHeight: height = 0 } = root.current ?? {};
      const { zoom, ...at } = flow.getViewport();
      const left = x * zoom + at.x;
      const top = y * zoom + at.y;
      const size = STICKY_SIZE * zoom;
      const inView = left >= 0 && top >= 0 && left + size <= width && top + size <= height - BAR;
      if (inView && zoom >= READABLE) {
        return;
      }
      const middle = { x: x + STICKY_SIZE / 2, y: y + STICKY_SIZE / 2 };
      const near = Math.max(zoom, SMALL_SCREEN);
      void flow.setCenter(middle.x, middle.y, { zoom: near, duration: 400 });
    }

    return {
      lookAt,
      show,
      start: (board: StickyBoard, noteId: string | undefined) => {
        const note = board.notes.find(({ id }) => id === noteId);
        if (note) {
          void flow.setCenter(note.x + STICKY_SIZE / 2, note.y + STICKY_SIZE / 2, { zoom: 1 });
          return;
        }
        void showAll(board);
      },
    };
  }, [flow, root]);
}
