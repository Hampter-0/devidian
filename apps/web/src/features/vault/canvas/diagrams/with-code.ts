import type { CanvasNode } from "@devidian/shared";
import { readDiagram } from "./draw-diagram.js";
import { namesIn } from "./edit/edit-parts.js";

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

// The same after a part was changed on the canvas itself: whatever is still there stays put.
export function withEdited(item: CanvasNode, text: string, renamed: Record<string, string> = {}) {
  if (item.kind !== "diagram") {
    return item;
  }
  const { moved, ...rest } = item;
  const names = new Set(namesIn({ code: text, diagram: item.diagram }));
  const kept = Object.entries(moved ?? {})
    .map(([name, move]) => [renamed[name] ?? name, move] as const)
    .filter(([name]) => names.has(name));
  if (kept.length === 0) {
    return { ...rest, text };
  }
  return { ...rest, text, moved: Object.fromEntries(kept) };
}

export function withoutMoves(item: CanvasNode): CanvasNode {
  if (item.kind !== "diagram") {
    return item;
  }
  const { moved: _moved, ...rest } = item;
  return rest;
}
