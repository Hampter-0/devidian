import { useReactFlow } from "@xyflow/react";
import { useState, type PointerEvent } from "react";
import { GRID } from "../canvas-model.js";
import type { Place } from "../sketch-path.js";
import type { Moves } from "./moves.js";

function moved(before: Moves, keys: string[], by: Place): Moves {
  const next = { ...before };
  for (const key of keys) {
    const { x, y } = before[key] ?? { x: 0, y: 0 };
    next[key] = { x: x + by.x, y: y + by.y };
  }
  return next;
}

const snapped = (distance: number) => Math.round(distance / GRID) * GRID;

// Drags parts of a diagram around. Nothing is kept until they are let go of.
export function usePartDrag(moves: Moves, onDrop: (moves: Moves) => void) {
  const { getZoom } = useReactFlow();
  const [busy, setBusy] = useState<Moves>();

  function startDrag(event: PointerEvent<HTMLElement>, keys: string[]) {
    if (event.button !== 0 || keys.length === 0) {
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
      next = moved(moves, keys, by);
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

  return { moves: busy ?? moves, dragging: busy !== undefined, startDrag };
}
