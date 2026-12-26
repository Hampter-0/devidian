import { useReactFlow, useViewport } from "@xyflow/react";
import { useState, type PointerEvent } from "react";
import { CanvasIconView } from "../../canvas-icons.js";
import type { Place } from "../../sketch-path.js";
import { shapePath } from "../../shape-path.js";
import { shapeNamed } from "../looks.js";
import type { NewPart } from "../edit/edit-parts.js";
import type { PartsState } from "./use-parts.js";

interface PartToolLayerProps {
  parts: PartsState;
  // What a click puts down. Without it, dragging draws a line.
  part: NewPart | undefined;
}

// What the pointer is over in this diagram: a part, and the group that is or is around it.
function underPointer({ clientX, clientY }: PointerEvent, id = "") {
  const found = document
    .elementsFromPoint(clientX, clientY)
    .map((element) => element.closest("[data-part]"))
    .find((element) => element?.closest(`.react-flow__node[data-id="${CSS.escape(id)}"]`));
  return {
    part: found?.getAttribute("data-part") ?? undefined,
    group: found?.getAttribute("data-in") ?? undefined,
  };
}

const TYPE_SHAPES: Record<string, string> = { event: "circle", gateway: "diamond" };

function ghostOf({ props = {}, group }: NewPart) {
  if (group) {
    return { width: 160, height: 110, path: shapePath("rounded", 160, 110) };
  }
  if (props.type === "event" || props.type === "gateway" || props.icon) {
    const shape = shapeNamed(TYPE_SHAPES[props.type ?? ""]) ?? "rounded";
    return { width: 56, height: 56, path: shapePath(shape, 56, 56) };
  }
  const shape = shapeNamed(props.shape) ?? "rounded";
  let height = 48;
  if (shape === "diamond") {
    height = 90;
  }
  return { width: 130, height, path: shapePath(shape, 130, height) };
}

// Lies over the canvas while there is something to add to a diagram.
export function PartToolLayer({ parts, part }: PartToolLayerProps) {
  const { screenToFlowPosition } = useReactFlow();
  const { x, y, zoom } = useViewport();
  const [at, setAt] = useState<Place>();
  const [line, setLine] = useState<{ from: string; start: Place }>();
  const id = parts.active?.id;
  const ghost = part && ghostOf(part);

  function move(event: PointerEvent) {
    setAt(screenToFlowPosition({ x: event.clientX, y: event.clientY }));
    const { part: key, group } = underPointer(event, id);
    let over = group;
    if (!part) {
      over = key;
    }
    if (over !== parts.over) {
      parts.setOver(over);
    }
  }

  function start(event: PointerEvent) {
    const { part: from } = underPointer(event, id);
    if (event.button !== 0 || part || from === undefined) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    setLine({ from, start: screenToFlowPosition({ x: event.clientX, y: event.clientY }) });
  }

  function stop(event: PointerEvent) {
    const { part: key, group } = underPointer(event, id);
    if (part && event.button === 0) {
      parts.add(part, group);
      return;
    }
    if (line && key !== undefined && key !== line.from) {
      parts.connect(line.from, key);
    }
    setLine(undefined);
  }

  return (
    <div
      data-testid="part-tool-layer"
      className="absolute inset-0 z-10 cursor-crosshair touch-none"
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={stop}
      onPointerLeave={() => {
        setAt(undefined);
        parts.setOver(undefined);
      }}
    >
      {at && ghost && (
        <div
          aria-hidden
          className="pointer-events-none absolute top-0 left-0 origin-top-left text-obsidian-300 opacity-70"
          style={{
            width: ghost.width,
            height: ghost.height,
            transform: `translate(${String(x + at.x * zoom)}px, ${String(y + at.y * zoom)}px) scale(${String(zoom)}) translate(-50%, -50%)`,
          }}
        >
          <svg className="absolute size-full overflow-visible">
            <path
              d={ghost.path}
              className="fill-obsidian-500/20 stroke-obsidian-500"
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />
          </svg>
          {part.props?.icon && (
            <span className="absolute inset-0 grid place-items-center">
              <CanvasIconView name={part.props.icon} className="size-8" />
            </span>
          )}
        </div>
      )}
      {at && line && (
        <svg aria-hidden className="pointer-events-none size-full">
          <g transform={`translate(${String(x)} ${String(y)}) scale(${String(zoom)})`}>
            <line
              x1={line.start.x}
              y1={line.start.y}
              x2={at.x}
              y2={at.y}
              strokeWidth={2}
              className="stroke-obsidian-500"
            />
          </g>
        </svg>
      )}
    </div>
  );
}
