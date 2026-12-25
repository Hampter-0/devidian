import type { NodeProps } from "@xyflow/react";
import { hexOf } from "./canvas-colors.js";
import type { FlowNode } from "./canvas-model.js";
import { LINE_WIDTHS } from "./canvas-text.js";
import { SizeFrame } from "./SizeFrame.js";
import { brushLook } from "./brushes.js";
import { sketchPath } from "./sketch-path.js";

export function SketchNode({ data, selected, width, height }: NodeProps<FlowNode>) {
  const { item } = data;
  if (item.kind !== "sketch") {
    return null;
  }
  const scaleX = (width ?? item.width) / item.drawnWidth;
  const scaleY = (height ?? item.height) / item.drawnHeight;
  const path = sketchPath(item.points, scaleX, scaleY);
  const look = brushLook(item.brush, LINE_WIDTHS[item.lineWidth ?? "m"]);
  return (
    <div className="pointer-events-none relative size-full">
      <SizeFrame selected={selected} minWidth={1} minHeight={1} />
      <svg aria-label="Sketch" className="absolute inset-0 size-full overflow-visible">
        <path
          d={path}
          fill="none"
          stroke={hexOf(item.color)}
          strokeLinecap="round"
          strokeLinejoin="round"
          {...look}
        />
        <path d={path} fill="none" stroke="transparent" strokeWidth={16} pointerEvents="stroke" />
      </svg>
    </div>
  );
}
