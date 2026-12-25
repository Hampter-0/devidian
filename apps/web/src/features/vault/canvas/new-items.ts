import type { CanvasDevice, CanvasDiagram, CanvasEdge, CanvasNode } from "@devidian/shared";

// Leaves out what every node gets when it is put somewhere.
type Placed = "id" | "x" | "y" | "parentId";
type Without<T> = T extends unknown ? Omit<T, Placed> : never;
export type NewNode = Without<CanvasNode>;

const text = { text: "", textSize: 14 } as const;
const SQUARE = new Set(["circle", "diamond", "triangle", "star"]);

export function newShape(changes: Partial<Extract<NewNode, { kind: "shape" }>> = {}): NewNode {
  const size = { width: 160, height: 80 };
  if (SQUARE.has(changes.shape ?? "")) {
    size.width = 120;
    size.height = 120;
  }
  return {
    kind: "shape",
    shape: "rounded",
    icon: null,
    color: "default",
    empty: true,
    ...text,
    ...size,
    ...changes,
  };
}

export const NEW_TEXT: Extract<NewNode, { kind: "text" }> = {
  kind: "text",
  color: "default",
  ...text,
  width: 120,
  height: 28,
};

export function newFigure(name: string): NewNode {
  return { kind: "group", color: "gray", text: name, width: 480, height: 320 };
}

export function newIcon(icon: string): NewNode {
  return { kind: "icon", icon, color: "default", ...text, width: 72, height: 72 };
}

const DEVICE_SIZES: Record<CanvasDevice, [number, number]> = {
  phone: [240, 500],
  tablet: [420, 560],
  desktop: [720, 450],
  browser: [720, 480],
};

export function newDevice(device: CanvasDevice): NewNode {
  const [width, height] = DEVICE_SIZES[device];
  return { kind: "device", device, color: "default", text: "", width, height };
}

export function newTable(): NewNode {
  return {
    kind: "table",
    color: "blue",
    text: "table",
    columns: [{ id: crypto.randomUUID(), text: "id", type: "uuid", key: "primary" }],
  };
}

export const NEW_CODE: NewNode = { kind: "code", color: "gray", language: null, text: "" };

export function newDiagram(diagram: CanvasDiagram, text: string): NewNode {
  return { kind: "diagram", diagram, color: "default", text };
}

const isColumn = (side: string) => side.includes(":");

interface Ends {
  source: string;
  target: string;
  sourceHandle: string | null;
  targetHandle: string | null;
}

// Between two columns it says how many rows belong together, elsewhere it is an arrow.
export function newEdge(
  { source, target, sourceHandle, targetHandle }: Ends,
  end: CanvasEdge["end"] = "arrow",
): CanvasEdge {
  const sourceSide = sourceHandle ?? "";
  const targetSide = targetHandle ?? "";
  const edge: CanvasEdge = {
    id: crypto.randomUUID(),
    source,
    target,
    sourceSide,
    targetSide,
    text: "",
    color: "default",
    line: "solid",
    route: "steps",
    start: "none",
    end,
  };
  if (isColumn(sourceSide) && isColumn(targetSide)) {
    return { ...edge, start: "many", end: "one" };
  }
  return edge;
}
