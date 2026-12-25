import type { CanvasEdge, CanvasNode } from "@devidian/shared";

// Leaves out what every node gets when it is put somewhere.
type Placed = "id" | "x" | "y" | "parentId";
type Without<T> = T extends unknown ? Omit<T, Placed> : never;
export type NewNode = Without<CanvasNode>;

const text = { text: "", textSize: "medium" } as const;

export function newShape(changes: Partial<Extract<NewNode, { kind: "shape" }>> = {}): NewNode {
  const size = { width: 160, height: 80 };
  if (changes.shape === "circle" || changes.shape === "diamond" || changes.icon) {
    size.height = 120;
  }
  if (changes.shape === "circle" || changes.icon) {
    size.width = 120;
  }
  return {
    kind: "shape",
    shape: "rounded",
    icon: null,
    color: "purple",
    ...text,
    ...size,
    ...changes,
  };
}

export const NEW_TEXT: NewNode = { kind: "text", color: "gray", ...text, width: 200, height: 40 };

export const NEW_GROUP: NewNode = {
  kind: "group",
  color: "gray",
  text: "Group",
  width: 400,
  height: 280,
};

export function newTable(): NewNode {
  return {
    kind: "table",
    color: "blue",
    text: "table",
    columns: [{ id: crypto.randomUUID(), text: "id", type: "uuid", key: "primary" }],
  };
}

export const NEW_CODE: NewNode = { kind: "code", color: "gray", language: "typescript", text: "" };

const isColumn = (side: string) => side.includes(":");

interface Ends {
  source: string;
  target: string;
  sourceHandle: string | null;
  targetHandle: string | null;
}

// Between two columns it says how many rows belong together, elsewhere it is an arrow.
export function newEdge({ source, target, sourceHandle, targetHandle }: Ends): CanvasEdge {
  const sourceSide = sourceHandle ?? "";
  const targetSide = targetHandle ?? "";
  const edge: CanvasEdge = {
    id: crypto.randomUUID(),
    source,
    target,
    sourceSide,
    targetSide,
    text: "",
    color: "gray",
    line: "solid",
    route: "steps",
    start: "none",
    end: "arrow",
  };
  if (isColumn(sourceSide) && isColumn(targetSide)) {
    return { ...edge, start: "many", end: "one" };
  }
  return edge;
}
