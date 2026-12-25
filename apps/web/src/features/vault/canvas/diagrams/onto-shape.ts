import type { Place } from "../sketch-path.js";
import { shapePath } from "../shape-path.js";
import type { Area, SceneBlock } from "./scene.js";

const FILLS_ITS_BOX = new Set(["rounded", "rectangle"]);
let pencil: CanvasRenderingContext2D | null | undefined;

function getPencil() {
  pencil ??= document.createElement("canvas").getContext("2d");
  return pencil;
}

// A line stops at the box around a shape. This takes it on until it touches the shape itself.
export function ontoShape(end: Place, before: Place, block: Area | SceneBlock): Place {
  if (!("look" in block) || block.kind !== "shape" || !("Path2D" in window)) {
    return end;
  }
  const { look, x, y, width, height } = block;
  const shape = look.shape ?? "rounded";
  const context = getPencil();
  const length = Math.hypot(end.x - before.x, end.y - before.y);
  if (FILLS_ITS_BOX.has(shape) || !context || length === 0) {
    return end;
  }
  const outline = new Path2D(shapePath(shape, width, height));
  const step = { x: (end.x - before.x) / length, y: (end.y - before.y) / length };
  for (let far = 0; far < Math.max(width, height) / 2; far += 1) {
    const place = { x: end.x + step.x * far, y: end.y + step.y * far };
    if (context.isPointInPath(outline, place.x - x, place.y - y)) {
      return place;
    }
  }
  return end;
}

export function withEndsOnto(points: Place[], from: Area | undefined, to: Area | undefined) {
  const next = [...points];
  const [first, second] = points;
  const [last, before] = [points.at(-1), points.at(-2)];
  if (from && first && second) {
    next[0] = ontoShape(first, second, from);
  }
  if (to && last && before) {
    next[next.length - 1] = ontoShape(last, before, to);
  }
  return next;
}
