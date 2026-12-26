import { useViewport, ViewportPortal } from "@xyflow/react";
import type { ReactNode } from "react";
import type { Place } from "../sketch-path.js";

interface PlacedPinProps {
  at: Place;
  // Its lower left corner is at the place, instead of its middle.
  corner?: boolean;
  children: ReactNode;
}

// Keeps a pin at a place of the canvas, and as large as it is at any zoom.
export function PlacedPin({ at, corner, children }: PlacedPinProps) {
  const { zoom } = useViewport();
  let onto = "translate(-50%, -50%)";
  if (corner) {
    onto = "translateY(-100%)";
  }
  return (
    <ViewportPortal>
      <div
        className="canvas-screen-only absolute top-0 left-0 z-2000 origin-top-left"
        style={{
          transform: `translate(${String(at.x)}px, ${String(at.y)}px) scale(${String(1 / zoom)}) ${onto}`,
        }}
      >
        {children}
      </div>
    </ViewportPortal>
  );
}
