import type {
  CanvasAlign,
  CanvasColor,
  CanvasFont,
  CanvasNode,
  CanvasShape,
} from "@devidian/shared";
import { withFit } from "./fit-text.js";

interface Words {
  textSize?: number;
  font?: CanvasFont;
  align?: CanvasAlign;
}

// Changes how the words look of whatever has them.
export function withWords(item: CanvasNode, changes: Words): CanvasNode {
  if (item.kind === "text") {
    return withFit(item, { ...item, ...changes });
  }
  if (item.kind === "code") {
    return { ...item, textSize: changes.textSize ?? item.textSize };
  }
  if (item.kind === "shape" || item.kind === "icon") {
    return { ...item, ...changes };
  }
  return item;
}

// Null leaves a shape empty; nothing else can go without a colour.
export function withColor(item: CanvasNode, color: CanvasColor | null): CanvasNode {
  if (item.kind === "shape") {
    return { ...item, color: color ?? "default", empty: color === null };
  }
  return { ...item, color: color ?? item.color };
}

type Shape = Extract<CanvasNode, { kind: "shape" }>;

export function withShape(item: CanvasNode, changes: Partial<Shape>): CanvasNode {
  if (item.kind !== "shape") {
    return item;
  }
  return { ...item, ...changes };
}

export const withKind = (item: CanvasNode, shape: CanvasShape) => withShape(item, { shape });
