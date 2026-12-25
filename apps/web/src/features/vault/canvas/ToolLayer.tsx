import type { CanvasColor, CanvasWidth } from "@devidian/shared";
import { useReactFlow, useViewport } from "@xyflow/react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { cn } from "../../../lib/cn.js";
import { brushLook, type Brush } from "./brushes.js";
import { hexOf } from "./canvas-colors.js";
import type { LineEnd } from "./canvas-lines.js";
import type { Box } from "./canvas-moves.js";
import { LINE_WIDTHS } from "./canvas-text.js";
import { shapePath } from "./shape-path.js";
import { sketchPath, type Place } from "./sketch-path.js";
import { TOOL_SHAPES, type Tool } from "./tools.js";
import { useLineEnd } from "./use-line-end.js";

export interface Pen {
  brush: Brush;
  color: CanvasColor;
  lineWidth: CanvasWidth;
}

export interface Drawn {
  onBox: (box: Box | undefined, at: Place) => void;
  onLine: (from: LineEnd, to: LineEnd) => void;
  onSketch: (points: Place[]) => void;
}

interface ToolLayerProps extends Drawn {
  tool: Exclude<Tool, "select" | "hand" | "comment">;
  pen: Pen;
}

interface Stroke {
  points: Place[];
  from: LineEnd;
  // With Shift a box is as high as it is wide.
  even: boolean;
}

function boxOf({ points, even }: Stroke): Box {
  const first = points[0] ?? { x: 0, y: 0 };
  const last = points.at(-1) ?? first;
  let [width, height] = [Math.abs(last.x - first.x), Math.abs(last.y - first.y)];
  if (even) {
    width = Math.max(width, height);
    height = width;
  }
  let { x, y } = first;
  if (last.x < first.x) {
    x -= width;
  }
  if (last.y < first.y) {
    y -= height;
  }
  return { x, y, width, height };
}

// Lies over the canvas while a tool is picked, and shows what you are drawing with it.
export function ToolLayer({ tool, pen, onBox, onLine, onSketch }: ToolLayerProps) {
  const { screenToFlowPosition } = useReactFlow();
  const { x, y, zoom } = useViewport();
  const lineEnd = useLineEnd();
  const [stroke, setStroke] = useState<Stroke>();
  const layer = useRef<HTMLDivElement>(null);
  const isLine = tool === "arrow" || tool === "line";

  // Scrolling and zooming go on as usual under it.
  useEffect(() => {
    const element = layer.current;
    const pane = element?.closest(".react-flow")?.querySelector(".react-flow__pane");
    if (!element || !pane) {
      return undefined;
    }
    function pass(event: WheelEvent) {
      event.preventDefault();
      pane?.dispatchEvent(new WheelEvent("wheel", event));
    }
    element.addEventListener("wheel", pass, { passive: false });
    return () => {
      element.removeEventListener("wheel", pass);
    };
  }, []);

  const placeOf = (event: PointerEvent) =>
    screenToFlowPosition({ x: event.clientX, y: event.clientY });

  function start(event: PointerEvent) {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const place = placeOf(event);
    const { end, at } = lineEnd(place, !isLine || event.ctrlKey);
    setStroke({ points: [at], from: end, even: event.shiftKey });
  }

  function move(event: PointerEvent) {
    if (!stroke) {
      return;
    }
    const place = placeOf(event);
    const even = event.shiftKey;
    if (tool === "draw") {
      setStroke({ ...stroke, points: [...stroke.points, place] });
      return;
    }
    const { at } = lineEnd(place, !isLine || event.ctrlKey);
    setStroke({ ...stroke, even, points: [...stroke.points.slice(0, 1), at] });
  }

  function stop(event: PointerEvent) {
    if (!stroke) {
      return;
    }
    setStroke(undefined);
    const [first] = stroke.points;
    const place = placeOf(event);
    if (!first) {
      return;
    }
    if (tool === "draw") {
      onSketch([...stroke.points, place]);
      return;
    }
    const short = Math.hypot(place.x - first.x, place.y - first.y) * zoom < 5;
    if (!isLine) {
      let box: Box | undefined;
      if (!short) {
        box = boxOf({ ...stroke, even: event.shiftKey, points: [first, place] });
      }
      onBox(box, first);
      return;
    }
    if (!short) {
      onLine(stroke.from, lineEnd(place, event.ctrlKey).end);
    }
  }

  let shown = "";
  let look: { strokeWidth: number; opacity?: number } = { strokeWidth: 1.5 };
  let color = hexOf("default");
  let at = { x: 0, y: 0 };
  if (stroke) {
    shown = sketchPath(stroke.points.flatMap((point) => [point.x, point.y]));
    const shape = TOOL_SHAPES[tool];
    if (shape || tool === "figure" || tool === "text") {
      const box = boxOf(stroke);
      at = box;
      shown = shapePath(shape ?? "rectangle", box.width, box.height);
    }
    if (tool === "draw") {
      color = hexOf(pen.color);
      look = brushLook(pen.brush, LINE_WIDTHS[pen.lineWidth]);
    }
  }

  return (
    <div
      ref={layer}
      data-testid="tool-layer"
      className={cn(
        "absolute inset-0 z-10 touch-none cursor-crosshair",
        tool === "text" && "cursor-text",
      )}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={stop}
      onPointerCancel={() => {
        setStroke(undefined);
      }}
    >
      <svg aria-hidden className="pointer-events-none size-full">
        <g
          transform={`translate(${String(x)} ${String(y)}) scale(${String(zoom)}) translate(${String(at.x)} ${String(at.y)})`}
        >
          <path
            d={shown}
            fill="none"
            stroke={color}
            strokeLinecap="round"
            strokeLinejoin="round"
            {...look}
          />
        </g>
      </svg>
    </div>
  );
}
