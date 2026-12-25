import { useReactFlow } from "@xyflow/react";
import type { PointerEvent } from "react";
import { useCanvasContext } from "./canvas-context.js";

// A line with loose ends can be taken anywhere; what is tied to something stays there.
export function useLineDrag(points: string[]) {
  const { shift, editable } = useCanvasContext();
  const { getZoom } = useReactFlow();
  if (!editable || points.length === 0) {
    return undefined;
  }
  return (event: PointerEvent<SVGPathElement>) => {
    if (event.button !== 0) {
      return;
    }
    const path = event.currentTarget;
    let last = { x: event.clientX, y: event.clientY };
    let moved = false;
    path.setPointerCapture(event.pointerId);

    function move({ clientX, clientY }: globalThis.PointerEvent) {
      const zoom = getZoom();
      const by = { x: (clientX - last.x) / zoom, y: (clientY - last.y) / zoom };
      if (!moved && Math.hypot(by.x, by.y) * zoom < 3) {
        return;
      }
      moved = true;
      last = { x: clientX, y: clientY };
      shift(points, by, true);
    }
    function stop() {
      path.removeEventListener("pointermove", move);
      path.removeEventListener("pointerup", stop);
      path.removeEventListener("pointercancel", stop);
      if (moved) {
        shift(points, { x: 0, y: 0 });
      }
    }
    path.addEventListener("pointermove", move);
    path.addEventListener("pointerup", stop);
    path.addEventListener("pointercancel", stop);
  };
}
