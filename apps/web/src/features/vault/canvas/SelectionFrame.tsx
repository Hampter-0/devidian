import { useReactFlow, useViewport, ViewportPortal } from "@xyflow/react";
import type { PointerEvent } from "react";
import { cn } from "../../../lib/cn.js";
import type { Box } from "./canvas-moves.js";
import type { DrawingState } from "./use-drawing.js";

const CORNERS = [
  { id: "top left", x: 0, y: 0, cursor: "cursor-nwse-resize" },
  { id: "top right", x: 1, y: 0, cursor: "cursor-nesw-resize" },
  { id: "bottom right", x: 1, y: 1, cursor: "cursor-nwse-resize" },
  { id: "bottom left", x: 0, y: 1, cursor: "cursor-nesw-resize" },
];
const SMALLEST = 20;

interface SelectionFrameProps {
  state: DrawingState;
  box: Box;
}

// Around everything that is selected, with corners to make it bigger or smaller together.
export function SelectionFrame({ state, box }: SelectionFrameProps) {
  const { screenToFlowPosition } = useReactFlow();
  const { zoom } = useViewport();

  function start(event: PointerEvent, corner: (typeof CORNERS)[number]) {
    event.preventDefault();
    event.stopPropagation();
    const handle = event.currentTarget;
    const before = state.drawing;
    // The corner across stays where it is.
    const fixed = { x: box.x + (1 - corner.x) * box.width, y: box.y + (1 - corner.y) * box.height };
    let to = box;
    handle.setPointerCapture(event.pointerId);

    function move(moved: Event) {
      if (!(moved instanceof globalThis.PointerEvent)) {
        return;
      }
      const at = screenToFlowPosition({ x: moved.clientX, y: moved.clientY });
      const scale = Math.max(
        Math.abs(at.x - fixed.x) / Math.max(box.width, 1),
        Math.abs(at.y - fixed.y) / Math.max(box.height, 1),
        SMALLEST / Math.max(box.width, box.height),
      );
      const [width, height] = [box.width * scale, box.height * scale];
      to = {
        x: fixed.x - (1 - corner.x) * width,
        y: fixed.y - (1 - corner.y) * height,
        width,
        height,
      };
      state.stretch(before, box, to, true);
    }
    function stop() {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", stop);
      handle.removeEventListener("pointercancel", stop);
      state.stretch(before, box, to, false);
    }
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", stop);
    handle.addEventListener("pointercancel", stop);
  }

  return (
    <ViewportPortal>
      <div
        className="canvas-screen-only pointer-events-none absolute top-0 left-0 z-2000 border-obsidian-500"
        style={{
          width: box.width,
          height: box.height,
          borderWidth: 1 / zoom,
          transform: `translate(${String(box.x)}px, ${String(box.y)}px)`,
        }}
      >
        {CORNERS.map((corner) => (
          <span
            key={corner.id}
            data-corner={corner.id}
            onPointerDown={(event) => {
              start(event, corner);
            }}
            className={cn(
              "nopan nodrag pointer-events-auto absolute size-2.5 rounded-[2px] border border-obsidian-500 bg-white",
              corner.cursor,
            )}
            style={{
              left: `${String(corner.x * 100)}%`,
              top: `${String(corner.y * 100)}%`,
              transform: `translate(-50%, -50%) scale(${String(1 / zoom)})`,
            }}
          />
        ))}
      </div>
    </ViewportPortal>
  );
}
