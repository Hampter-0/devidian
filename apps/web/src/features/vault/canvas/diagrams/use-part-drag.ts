import { useReactFlow } from "@xyflow/react";
import { useState, type PointerEvent } from "react";
import { GRID } from "../canvas-model.js";
import type { Place } from "../sketch-path.js";
import type { Grow, Moves } from "./moves.js";

export function moved(before: Moves, keys: string[], by: Place): Moves {
  const next = { ...before };
  for (const key of keys) {
    const { x, y } = before[key] ?? { x: 0, y: 0 };
    next[key] = { ...before[key], x: x + by.x, y: y + by.y };
  }
  return next;
}

const NO_GROW: Grow = { left: 0, top: 0, right: 0, bottom: 0 };

export interface Corner {
  x: "left" | "right";
  y: "top" | "bottom";
}

const snapped = (distance: number) => Math.round(distance / GRID) * GRID;

// Drags parts of a diagram around. Nothing is kept until they are let go of.
export function usePartDrag(moves: Moves, onDrop: (moves: Moves) => void) {
  const { getZoom } = useReactFlow();
  const [busy, setBusy] = useState<Moves>();

  function startDrag(event: PointerEvent<HTMLElement>, keys: string[]) {
    if (keys.length > 0) {
      follow(event, (by) => moved(moves, keys, by));
    }
  }

  // Pulls at a corner of a group, which never gets smaller than what is in it.
  function startResize(event: PointerEvent<HTMLElement>, key: string, side: Corner) {
    const { grow = NO_GROW, ...place } = moves[key] ?? { x: 0, y: 0 };
    follow(event, ({ x, y }) => {
      const next = { ...grow };
      if (side.x === "left") {
        next.left = Math.max(0, grow.left - x);
      } else {
        next.right = Math.max(0, grow.right + x);
      }
      if (side.y === "top") {
        next.top = Math.max(0, grow.top - y);
      } else {
        next.bottom = Math.max(0, grow.bottom + y);
      }
      return { ...moves, [key]: { ...place, grow: next } };
    });
  }

  function follow(event: PointerEvent<HTMLElement>, change: (by: Place) => Moves) {
    if (event.button !== 0) {
      return;
    }
    const part = event.currentTarget;
    const start = { x: event.clientX, y: event.clientY };
    let next: Moves | undefined;
    part.setPointerCapture(event.pointerId);

    function move({ clientX, clientY }: globalThis.PointerEvent) {
      const zoom = getZoom();
      const by = {
        x: snapped((clientX - start.x) / zoom),
        y: snapped((clientY - start.y) / zoom),
      };
      if (!next && by.x === 0 && by.y === 0) {
        return;
      }
      next = change(by);
      setBusy(next);
    }
    function stop() {
      part.removeEventListener("pointermove", move);
      part.removeEventListener("pointerup", stop);
      part.removeEventListener("pointercancel", stop);
      setBusy(undefined);
      if (next) {
        onDrop(next);
      }
    }
    part.addEventListener("pointermove", move);
    part.addEventListener("pointerup", stop);
    part.addEventListener("pointercancel", stop);
  }

  return { moves: busy ?? moves, dragging: busy !== undefined, startDrag, startResize };
}
