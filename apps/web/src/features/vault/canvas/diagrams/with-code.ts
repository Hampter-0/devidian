import type { CanvasNode } from "@devidian/shared";
import { readDiagram } from "./draw-diagram.js";

// What was dragged stays where it is, until there is something else in the diagram.
export function withCode(item: CanvasNode, text: string): CanvasNode {
  if (item.kind !== "diagram") {
    return item;
  }
  const outlines = [item.text, text].map((code) => readDiagram(item.diagram, code).outline);
  if (outlines[0] === outlines[1]) {
    return { ...item, text };
  }
  const { moved: _moved, ...rest } = item;
  return { ...rest, text };
}

export function withoutMoves(item: CanvasNode): CanvasNode {
  if (item.kind !== "diagram") {
    return item;
  }
  const { moved: _moved, ...rest } = item;
  return rest;
}
