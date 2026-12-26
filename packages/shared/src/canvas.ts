import { attachmentIdsIn, withAttachmentIds } from "./attachments.js";
import { z } from "zod";

export const CANVAS_COLORS = [
  // White on dark, black on light.
  "default",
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
  "triangle",
  "trapezoid",
  "star",
] as const;
export const CANVAS_DEVICES = ["phone", "tablet", "desktop", "browser"] as const;
export const CANVAS_WIDTHS = ["s", "m", "l", "xl"] as const;
export const CANVAS_FILLS = ["pastel", "bold", "outline"] as const;
export const CANVAS_EFFECTS = ["plain", "shadow", "watercolor"] as const;
export const CANVAS_FONTS = ["rough", "clean", "mono"] as const;
export const CANVAS_ALIGNS = ["left", "center", "right"] as const;
// Icons that got a name of their own; every other icon goes by the name it has in the icon set.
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
export const CANVAS_DIAGRAMS = ["flow", "architecture", "entities", "sequence", "process"] as const;
export const CANVAS_ENDS = ["none", "arrow", "one", "many", "zero-one", "zero-many"] as const;

export const CANVAS_NODES_MAX = 2000;
export const CANVAS_EDGES_MAX = 4000;
export const CANVAS_TEXT_MAX = 5000;
export const CANVAS_CODE_MAX = 20_000;
export const CANVAS_COLUMNS_MAX = 100;
export const CANVAS_POINTS_MAX = 5000;

const id = z.string().min(1).max(64);
const words = z.string().max(CANVAS_TEXT_MAX);
const label = z.string().max(200);
const place = z.number().min(-1_000_000).max(1_000_000);
const size = z.number().min(1).max(20_000);
const color = z.union([z.enum(CANVAS_COLORS), z.string().regex(/^#[0-9a-f]{6}$/)]);
// The names are from before it was a number of pixels.
const textSize = z.union([z.enum(["small", "medium", "large"]), z.number().min(6).max(200)]);
const icon = z
  .string()
  .regex(/^[a-z0-9-]+$/)
  .max(80);
const lineWidth = z.enum(CANVAS_WIDTHS).optional();

const base = {
  id,
  // From the corner of the group it is in, or of the canvas.
  x: place,
  y: place,
  color,
  // The group it is in.
  parentId: id.nullable(),
  // What is selected and moved together, from the innermost out.
  bundles: z.array(id).max(20).optional(),
};
const written = {
  text: words,
  textSize,
  font: z.enum(CANVAS_FONTS).optional(),
  align: z.enum(CANVAS_ALIGNS).optional(),
};
const filled = {
  fill: z.enum(CANVAS_FILLS).optional(),
  effect: z.enum(CANVAS_EFFECTS).optional(),
  // Of the edge; without one it goes with the colour.
  stroke: color.optional(),
  lineWidth,
  dashed: z.boolean().optional(),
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
    icon: icon.nullable(),
    // Only an edge, without a colour inside.
    empty: z.boolean().optional(),
    ...written,
    ...filled,
  }),
  z.object({ ...base, ...sized, kind: z.literal("text"), ...written }),
  z.object({ ...base, ...sized, kind: z.literal("icon"), icon, ...written }),
  z.object({
    ...base,
    ...sized,
    kind: z.literal("device"),
    device: z.enum(CANVAS_DEVICES),
    text: label,
  }),
  z.object({
    ...base,
    ...sized,
    kind: z.literal("image"),
    // Where the file is, the same as in the text of a note.
    src: z.string().regex(/^\/api\/attachments\/[0-9a-f-]{36}\/file$/),
    text: label,
  }),
  // Drawn by hand, as points from its corner: x and y in turn.
  z.object({
    ...base,
    ...sized,
    kind: z.literal("sketch"),
    brush: z.enum(["pen", "marker"]),
    points: z
      .array(z.number())
      .min(2)
      .max(2 * CANVAS_POINTS_MAX),
    // The size its points were drawn in.
    drawnWidth: size,
    drawnHeight: size,
    lineWidth,
    text: label,
  }),
  // Where a line ends that isn't tied to anything.
  z.object({ ...base, kind: z.literal("point"), text: label }),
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
    // Without one it is worked out from the code.
    language: z.enum(CANVAS_LANGUAGES).nullable(),
    text: z.string().max(CANVAS_CODE_MAX),
    textSize: textSize.optional(),
  }),
  // Drawn from what is written in it.
  z.object({
    ...base,
    kind: z.literal("diagram"),
    diagram: z.enum(CANVAS_DIAGRAMS),
    text: z.string().max(CANVAS_CODE_MAX),
    // How far parts were dragged from where they would be, by name.
    moved: z
      .record(
        z.string().max(200),
        // A group can be larger than what is in it, by so much on every side.
        z.object({
          x: place,
          y: place,
          grow: z.object({ left: place, top: place, right: place, bottom: place }).optional(),
        }),
      )
      .optional(),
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
  lineWidth,
  textSize: textSize.optional(),
  font: z.enum(CANVAS_FONTS).optional(),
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
export type CanvasColor = z.infer<typeof color>;
export type NamedCanvasColor = (typeof CANVAS_COLORS)[number];
export type CanvasShape = (typeof CANVAS_SHAPES)[number];
export type CanvasIcon = (typeof CANVAS_ICONS)[number];
export type CanvasLanguage = (typeof CANVAS_LANGUAGES)[number];
export type CanvasEnd = (typeof CANVAS_ENDS)[number];
export type CanvasDevice = (typeof CANVAS_DEVICES)[number];
export type CanvasDiagram = (typeof CANVAS_DIAGRAMS)[number];
export type CanvasWidth = (typeof CANVAS_WIDTHS)[number];
export type CanvasFill = (typeof CANVAS_FILLS)[number];
export type CanvasEffect = (typeof CANVAS_EFFECTS)[number];
export type CanvasFont = (typeof CANVAS_FONTS)[number];
export type CanvasAlign = (typeof CANVAS_ALIGNS)[number];
export type CanvasTextSize = z.infer<typeof textSize>;
export type SaveCanvasInput = z.infer<typeof saveCanvasSchema>;

const LONGEST: Record<CanvasNode["kind"], number> = {
  shape: CANVAS_TEXT_MAX,
  text: CANVAS_TEXT_MAX,
  group: 200,
  table: 200,
  code: CANVAS_CODE_MAX,
  icon: CANVAS_TEXT_MAX,
  device: 200,
  image: 200,
  sketch: 200,
  point: 200,
  diagram: CANVAS_CODE_MAX,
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

// The files that images on a canvas show.
export function canvasFileIds(canvas: Canvas | null) {
  const images = canvas?.nodes.filter(({ kind }) => kind === "image") ?? [];
  return attachmentIdsIn(JSON.stringify(images));
}

export function withCanvasFileIds(canvas: Canvas, ids: Map<string, string>): Canvas {
  return {
    ...canvas,
    nodes: canvas.nodes.map((node) => {
      if (node.kind !== "image") {
        return node;
      }
      return { ...node, src: withAttachmentIds(node.src, ids) };
    }),
  };
}
