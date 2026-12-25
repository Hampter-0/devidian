import { Position } from "@xyflow/react";
import { placeOf, sizeOf, type FlowNode } from "./canvas-model.js";

export const WAYS: Record<string, Position> = {
  arrowleft: Position.Left,
  arrowright: Position.Right,
  arrowup: Position.Top,
  arrowdown: Position.Bottom,
};

const STEPS: Record<Position, [number, number]> = {
  [Position.Left]: [-1, 0],
  [Position.Right]: [1, 0],
  [Position.Top]: [0, -1],
  [Position.Bottom]: [0, 1],
};

export function stepTo(way: Position, distance: number) {
  const [x, y] = STEPS[way];
  return { x: x * distance, y: y * distance };
}

function middleOf(node: FlowNode, nodes: FlowNode[]) {
  const { x, y } = placeOf(node, nodes);
  const { width, height } = sizeOf(node);
  return { x: x + width / 2, y: y + height / 2 };
}

// The middle of the side that faces that way.
export function sideOf(node: FlowNode, way: Position, nodes: FlowNode[]) {
  const middle = middleOf(node, nodes);
  const { width, height } = sizeOf(node);
  const [x, y] = STEPS[way];
  return { x: middle.x + (x * width) / 2, y: middle.y + (y * height) / 2 };
}

// The nearest one on that side, rather straight ahead than off to a side.
export function nearestTo(node: FlowNode, way: Position, nodes: FlowNode[]) {
  const from = middleOf(node, nodes);
  const [x, y] = STEPS[way];
  let best: { node: FlowNode; away: number } | undefined;
  for (const other of nodes) {
    const to = middleOf(other, nodes);
    const ahead = (to.x - from.x) * x + (to.y - from.y) * y;
    const beside = Math.abs((to.x - from.x) * y) + Math.abs((to.y - from.y) * x);
    const away = ahead + 2 * beside;
    const counts = other.id !== node.id && other.type !== "point" && other.type !== "group";
    if (counts && ahead > 1 && away < (best?.away ?? Infinity)) {
      best = { node: other, away };
    }
  }
  return best?.node;
}
