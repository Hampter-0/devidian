import { useViewport, ViewportPortal } from "@xyflow/react";
import type { ReactNode } from "react";
import type { Place } from "../sketch-path.js";

// Keeps a pin at a place of the canvas, and as large as it is at any zoom.
export function PlacedPin({ at, children }: { at: Place; children: ReactNode }) {
  const { zoom } = useViewport();
  return (
    <ViewportPortal>
      <div
        className="canvas-screen-only absolute top-0 left-0 z-2000 origin-top-left"
        style={{
          transform: `translate(${String(at.x)}px, ${String(at.y)}px) scale(${String(1 / zoom)}) translateY(-100%)`,
        }}
      >
        {children}
      </div>
    </ViewportPortal>
  );
}
