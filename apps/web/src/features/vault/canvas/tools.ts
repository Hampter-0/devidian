import type { CanvasShape } from "@devidian/shared";

export type Tool =
  | "select"
  | "hand"
  | "rectangle"
  | "ellipse"
  | "arrow"
  | "line"
  | "draw"
  | "text"
  | "figure"
  | "comment";

export const TOOL_SHAPES: Partial<Record<Tool, CanvasShape>> = {
  rectangle: "rounded",
  ellipse: "circle",
};

// The keys that pick a tool.
export const TOOL_KEYS: Record<string, Tool> = {
  v: "select",
  "1": "select",
  h: "hand",
  r: "rectangle",
  "2": "rectangle",
  o: "ellipse",
  "3": "ellipse",
  a: "arrow",
  "4": "arrow",
  l: "line",
  "5": "line",
  d: "draw",
  "6": "draw",
  t: "text",
  "7": "text",
  f: "figure",
};
