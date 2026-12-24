import { useRef, type PointerEvent } from "react";
import type { GraphLayout } from "./use-graph-layout.js";

// Less than this is still a click.
const SLACK = 4;

// Dragging a node, or clicking it when it hardly moves.
export function useNodeDrag({ drag, drop }: GraphLayout, onPick: (id: string) => void) {
  const start = useRef<{ id: string; x: number; y: number; moved: boolean }>(undefined);

  return (id: string) => ({
    onPointerDown: (event: PointerEvent<SVGGElement>) => {
      if (event.button !== 0) {
        return;
      }
      event.currentTarget.setPointerCapture(event.pointerId);
      start.current = { id, x: event.clientX, y: event.clientY, moved: false };
    },
    onPointerMove: ({ clientX, clientY }: PointerEvent) => {
      const { current } = start;
      if (current?.id !== id) {
        return;
      }
      current.moved ||= Math.hypot(clientX - current.x, clientY - current.y) > SLACK;
      if (current.moved) {
        drag(id, clientX, clientY);
      }
    },
    onPointerUp: () => {
      const { current } = start;
      start.current = undefined;
      if (current?.moved) {
        drop(id);
        return;
      }
      if (current) {
        onPick(id);
      }
    },
    onPointerCancel: () => {
      start.current = undefined;
      drop(id);
    },
  });
}
