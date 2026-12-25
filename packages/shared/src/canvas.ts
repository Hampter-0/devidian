import { z } from "zod";

export const CANVAS_COLORS = [
  "gray",
  "purple",
  "blue",
  "cyan",
  "green",
  "yellow",
  "orange",
  "red",
  "pink",
] as const;
export const CANVAS_SHAPES = [
  "rectangle",
  "rounded",
  "pill",
  "circle",
  "diamond",
  "parallelogram",
  "hexagon",
  "cylinder",
  "document",
] as const;
export const CANVAS_ICONS = [
  "user",
  "users",
  "monitor",
  "phone",
  "browser",
  "server",
  "database",
  "storage",
  "cloud",
  "container",
  "function",
  "queue",
  "api",
  "network",
  "lock",
  "key",
  "mail",
  "bell",
  "clock",
  "file",
  "folder",
  "settings",
  "chart",
  "payment",
] as const;
export const CANVAS_LANGUAGES = [
  "plain",
  "bash",
  "c",
  "cpp",
  "csharp",
  "css",
  "go",
  "java",
  "javascript",
  "json",
  "kotlin",
  "markdown",
  "php",
  "python",
  "ruby",
  "rust",
  "sql",
  "swift",
  "typescript",
  "xml",
  "yaml",
] as const;
export const CANVAS_ENDS = ["none", "arrow", "one", "many", "zero-one", "zero-many"] as const;

export const CANVAS_NODES_MAX = 2000;
export const CANVAS_EDGES_MAX = 4000;
export const CANVAS_TEXT_MAX = 5000;
export const CANVAS_CODE_MAX = 20_000;
export const CANVAS_COLUMNS_MAX = 100;

const id = z.string().min(1).max(64);
const words = z.string().max(CANVAS_TEXT_MAX);
const label = z.string().max(200);
const place = z.number().min(-1_000_000).max(1_000_000);
const size = z.number().min(1).max(20_000);
const color = z.enum(CANVAS_COLORS);
const textSize = z.enum(["small", "medium", "large"]);

const base = {
  id,
  // From the corner of the group it is in, or of the canvas.
  x: place,
  y: place,
  color,
  // The group it is in.
  parentId: id.nullable(),
};
const sized = { width: size, height: size };

export const canvasColumnSchema = z.object({
  id,
  // Everything someone writes is called text, which is how searching finds it.
  text: label,
  type: label,
  key: z.enum(["none", "primary", "foreign", "unique"]),
});

export const canvasNodeSchema = z.discriminatedUnion("kind", [
  z.object({
    ...base,
    ...sized,
    kind: z.literal("shape"),
    shape: z.enum(CANVAS_SHAPES),
    icon: z.enum(CANVAS_ICONS).nullable(),
    text: words,
    textSize,
  }),
  z.object({ ...base, ...sized, kind: z.literal("text"), text: words, textSize }),
  z.object({ ...base, ...sized, kind: z.literal("group"), text: label }),
  // A table of a database.
  z.object({
    ...base,
    kind: z.literal("table"),
    text: label,
    columns: z.array(canvasColumnSchema).max(CANVAS_COLUMNS_MAX),
  }),
  z.object({
    ...base,
    kind: z.literal("code"),
    language: z.enum(CANVAS_LANGUAGES),
    text: z.string().max(CANVAS_CODE_MAX),
  }),
]);

export const canvasEdgeSchema = z.object({
  id,
  source: id,
  target: id,
  // The side it starts and ends at: top, right, bottom or left, or a side of a column of a table.
  sourceSide: z.string().max(100),
  targetSide: z.string().max(100),
  text: label,
  color,
  line: z.enum(["solid", "dashed", "dotted"]),
  route: z.enum(["steps", "curve", "straight"]),
  start: z.enum(CANVAS_ENDS),
  end: z.enum(CANVAS_ENDS),
});

interface Parts {
  nodes: z.infer<typeof canvasNodeSchema>[];
  edges: z.infer<typeof canvasEdgeSchema>[];
}

const isUnique = (ids: string[]) => new Set(ids).size === ids.length;

// Groups hold other things but not each other.
function fitsTogether({ nodes, edges }: Parts) {
  const ids = nodes.map((node) => node.id);
  const known = new Set(ids);
  const groups = new Set(nodes.filter(({ kind }) => kind === "group").map((node) => node.id));
  return (
    isUnique(ids) &&
    isUnique(edges.map((edge) => edge.id)) &&
    nodes.every(({ parentId, kind }) => {
      return parentId === null || (kind !== "group" && groups.has(parentId));
    }) &&
    edges.every(({ source, target }) => known.has(source) && known.has(target))
  );
}

export const canvasSchema = z
  .object({
    // What comes later lies on top.
    nodes: z.array(canvasNodeSchema).max(CANVAS_NODES_MAX),
    edges: z.array(canvasEdgeSchema).max(CANVAS_EDGES_MAX),
  })
  .refine(fitsTogether, "The parts of the canvas don't fit together");

export const saveCanvasSchema = z.object({
  canvas: canvasSchema,
  // The version it was drawn on.
  version: z.number().int(),
});

export type Canvas = z.infer<typeof canvasSchema>;
export type CanvasNode = z.infer<typeof canvasNodeSchema>;
export type CanvasEdge = z.infer<typeof canvasEdgeSchema>;
export type CanvasColumn = z.infer<typeof canvasColumnSchema>;
export type CanvasColor = (typeof CANVAS_COLORS)[number];
export type CanvasShape = (typeof CANVAS_SHAPES)[number];
export type CanvasIcon = (typeof CANVAS_ICONS)[number];
export type CanvasLanguage = (typeof CANVAS_LANGUAGES)[number];
export type CanvasEnd = (typeof CANVAS_ENDS)[number];
export type SaveCanvasInput = z.infer<typeof saveCanvasSchema>;

const LONGEST: Record<CanvasNode["kind"], number> = {
  shape: CANVAS_TEXT_MAX,
  text: CANVAS_TEXT_MAX,
  group: 200,
  table: 200,
  code: CANVAS_CODE_MAX,
};

// Changes everything that is written on a canvas, such as the {{variables}} of a template.
export function changeCanvasText(canvas: Canvas, change: (text: string) => string): Canvas {
  const short = (text: string) => change(text).slice(0, 200);
  return {
    nodes: canvas.nodes.map((node) => {
      const text = change(node.text).slice(0, LONGEST[node.kind]);
      if (node.kind !== "table") {
        return { ...node, text };
      }
      const columns = node.columns.map((column) => ({ ...column, text: short(column.text) }));
      return { ...node, text, columns };
    }),
    edges: canvas.edges.map((edge) => ({ ...edge, text: short(edge.text) })),
  };
}

export function canvasTexts({ nodes, edges }: Canvas) {
  return [
    ...nodes.flatMap((node) => {
      if (node.kind !== "table") {
        return [node.text];
      }
      return [node.text, ...node.columns.map(({ text }) => text)];
    }),
    ...edges.map(({ text }) => text),
  ].filter((text) => text !== "");
}
