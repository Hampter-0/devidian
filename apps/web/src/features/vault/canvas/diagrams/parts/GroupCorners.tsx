import type { PointerEvent } from "react";
import type { SceneFrame } from "../scene.js";
import type { Corner } from "../use-part-drag.js";

const CORNERS: (Corner & { place: string })[] = [
  { x: "left", y: "top", place: "-top-1.5 -left-1.5 cursor-nwse-resize" },
  { x: "right", y: "top", place: "-top-1.5 -right-1.5 cursor-nesw-resize" },
  { x: "left", y: "bottom", place: "-bottom-1.5 -left-1.5 cursor-nesw-resize" },
  { x: "right", y: "bottom", place: "-right-1.5 -bottom-1.5 cursor-nwse-resize" },
];

interface GroupCornersProps {
  frame: SceneFrame;
  onResize: (event: PointerEvent<HTMLElement>, key: string, corner: Corner) => void;
}

export function GroupCorners({ frame, onResize }: GroupCornersProps) {
  const { key, x, y, width, height } = frame;
  return (
    <div
      data-part={key}
      className="canvas-screen-only pointer-events-none absolute z-2"
      style={{ left: x, top: y, width, height }}
    >
      {CORNERS.map((corner) => (
        <span
          key={corner.place}
          data-corner={`${corner.y}-${corner.x}`}
          className={`nodrag nopan pointer-events-auto absolute size-3 rounded-xs border border-obsidian-500 bg-bg ${corner.place}`}
          onPointerDown={(event) => {
            onResize(event, key, corner);
          }}
        />
      ))}
    </div>
  );
}
