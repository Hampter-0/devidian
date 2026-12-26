import type { CanvasColor, CanvasShape } from "@devidian/shared";
import { SHAPES } from "../../canvas-names.js";

// What a shape is called in the code of a diagram.
export function shapeWord(shape: CanvasShape) {
  if (shape === "rounded") {
    return "rectangle";
  }
  if (shape === "pill") {
    return "oval";
  }
  return shape;
}

// The ones that have a name of their own there.
export const PART_SHAPES = SHAPES.filter((shape) => shape !== "rectangle");

export function colorWord(color: CanvasColor) {
  if (color === "default") {
    return undefined;
  }
  return color;
}

export const TYPES = { activity: "Activity", event: "Event", gateway: "Gateway" } as const;
export const SIZES = { small: "Small", medium: "Medium", large: "Large" } as const;

export type PartSize = keyof typeof SIZES;

export function sizeOfProps(size: string | undefined, usual: PartSize): PartSize {
  return (["small", "medium", "large"] as const).find((name) => name === size) ?? usual;
}

// The next one of a row, and after the last the first again.
export function nextOf<T>(all: readonly T[], now: T): T {
  return all[(all.indexOf(now) + 1) % all.length] ?? now;
}
