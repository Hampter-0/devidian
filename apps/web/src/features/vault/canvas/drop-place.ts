import { Position } from "@xyflow/react";
import { newShape, type NewNode } from "./new-items.js";
import { itemOf, type FlowNode } from "./canvas-model.js";

const OPPOSITE: Record<Position, Position> = {
  [Position.Left]: Position.Right,
  [Position.Right]: Position.Left,
  [Position.Top]: Position.Bottom,
  [Position.Bottom]: Position.Top,
};

export function sizeOfNew(item: NewNode) {
  if ("width" in item) {
    return { width: item.width, height: item.height };
  }
  return { width: 200, height: 80 };
}

// A line that is let go of in an empty place makes the next shape there, like the one before.
export function nextShape(from: FlowNode, side: Position, at: { x: number; y: number }) {
  const item = itemOf(from);
  let shape = newShape();
  if (item.kind === "shape") {
    const { kind: _kind, ...looks } = item;
    shape = newShape({ ...looks, text: "", icon: null, bundles: undefined });
  }
  const { width, height } = sizeOfNew(shape);
  const offsets: Record<Position, [number, number]> = {
    [Position.Right]: [0, -height / 2],
    [Position.Left]: [-width, -height / 2],
    [Position.Bottom]: [-width / 2, 0],
    [Position.Top]: [-width / 2, -height],
  };
  const [x, y] = offsets[side];
  return { shape, place: { x: at.x + x, y: at.y + y }, side: OPPOSITE[side] };
}

export function pointOf(event: MouseEvent | TouchEvent) {
  if ("clientX" in event) {
    return { x: event.clientX, y: event.clientY };
  }
  const touch = event.changedTouches[0];
  return { x: touch?.clientX ?? 0, y: touch?.clientY ?? 0 };
}
