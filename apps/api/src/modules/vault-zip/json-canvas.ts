import {
  CANVAS_TEXT_MAX,
  attachmentPath,
  canvasSchema,
  type Canvas,
  type CanvasColor,
  type CanvasEdge,
  type CanvasNode,
  type NamedCanvasColor,
} from "@devidian/shared";
import { z } from "zod";

// An open format for drawings, https://jsoncanvas.org. It knows less than a canvas here, so the
// whole thing goes along under a name of its own for when it comes back.
const OWN = "devidian";

const COLORS: Partial<Record<NamedCanvasColor, string>> = {
  red: "1",
  orange: "2",
  yellow: "3",
  green: "4",
  cyan: "5",
  purple: "6",
  blue: "#3b82f6",
  pink: "#ec4899",
};
const SIDES = ["top", "right", "bottom", "left"] as const;
const IMAGE = /\.(png|jpe?g|gif|webp|svg|avif)$/i;
const FALLBACK = { width: 260, height: 160 };

function textOf(node: CanvasNode) {
  if (node.kind === "code") {
    return `\`\`\`${node.language ?? ""}\n${node.text}\n\`\`\``;
  }
  if (node.kind === "diagram") {
    return `\`\`\`\n${node.text}\n\`\`\``;
  }
  if (node.kind === "table") {
    const rows = node.columns.map(({ text, type }) => `- ${text} ${type}`.trimEnd());
    return [`**${node.text}**`, ...rows].join("\n");
  }
  return node.text;
}

function codeOf(color: CanvasColor) {
  if (color.startsWith("#")) {
    return color;
  }
  return COLORS[color as NamedCanvasColor];
}

const sideOf = (side: string) => side.split(":").at(-1);

// The paths are where the files of images went, by their address here.
export function toJsonCanvas(canvas: Canvas, filePaths = new Map<string, string>()) {
  const byId = new Map(canvas.nodes.map((node) => [node.id, node]));
  // These have no place in the format.
  const known = canvas.nodes.filter(({ kind }) => kind !== "point" && kind !== "sketch");
  const knownIds = new Set(known.map(({ id }) => id));
  const nodes = known.map((node) => {
    const parent = byId.get(node.parentId ?? "");
    let size = FALLBACK;
    if ("width" in node) {
      size = { width: node.width, height: node.height };
    }
    const place = {
      id: node.id,
      x: node.x + (parent?.x ?? 0),
      y: node.y + (parent?.y ?? 0),
      ...size,
      color: codeOf(node.color),
    };
    if (node.kind === "group" || node.kind === "device") {
      return { ...place, type: "group", label: node.text };
    }
    const file = node.kind === "image" && filePaths.get(node.src);
    if (file) {
      return { ...place, type: "file", file };
    }
    return { ...place, type: "text", text: textOf(node) };
  });
  const end = (kind: CanvasEdge["end"]) => {
    if (kind === "none") {
      return "none";
    }
    return "arrow";
  };
  const tied = canvas.edges.filter(
    ({ source, target }) => knownIds.has(source) && knownIds.has(target),
  );
  const edges = tied.map((edge) => ({
    id: edge.id,
    fromNode: edge.source,
    fromSide: sideOf(edge.sourceSide),
    fromEnd: end(edge.start),
    toNode: edge.target,
    toSide: sideOf(edge.targetSide),
    toEnd: end(edge.end),
    color: codeOf(edge.color),
    label: edge.text || undefined,
  }));
  return JSON.stringify({ nodes, edges, [OWN]: canvas }, null, 2);
}

const number = z.number().catch(0);
const text = z.string().catch("");
const side = z.enum(SIDES);
const jsonCanvasSchema = z.object({
  nodes: z
    .array(
      z.object({
        id: z.coerce.string(),
        type: text,
        x: number,
        y: number,
        width: z.number().positive().catch(FALLBACK.width),
        height: z.number().positive().catch(FALLBACK.height),
        color: text,
        text,
        label: text,
        file: text,
        url: text,
      }),
    )
    .catch([]),
  edges: z
    .array(
      z.object({
        fromNode: z.coerce.string(),
        toNode: z.coerce.string(),
        fromSide: side.catch("right"),
        toSide: side.catch("left"),
        fromEnd: text,
        toEnd: text,
        color: text,
        label: text,
      }),
    )
    .catch([]),
});

function colorOf(color: string): CanvasColor {
  if (/^#[0-9a-f]{6}$/i.test(color)) {
    return color.toLowerCase();
  }
  const found = Object.entries(COLORS).find(([, code]) => code === color)?.[0];
  return (found as NamedCanvasColor | undefined) ?? "gray";
}

function fileLabel(path: string) {
  const name = path.split("/").at(-1) ?? "";
  return name.replace(/\.(md|canvas)$/i, "");
}

export interface ReadCanvas {
  canvas: Canvas;
  // Where the files of its images are, by the id of the image.
  files: Map<string, string>;
}

function readCanvas(canvas: unknown, files: Map<string, string>): ReadCanvas | undefined {
  const { data } = canvasSchema.safeParse(canvas);
  return data && { canvas: data, files };
}

// Undefined for a file that isn't a drawing.
export function fromJsonCanvas(json: string): ReadCanvas | undefined {
  let values: unknown;
  try {
    values = JSON.parse(json);
  } catch {
    return undefined;
  }
  const own = z.object({ [OWN]: canvasSchema }).safeParse(values).data?.[OWN];
  const parsed = jsonCanvasSchema.safeParse(values).data;
  const files = new Map<string, string>();
  if (own) {
    parsed?.nodes.forEach(({ id, file }) => files.set(id, file));
    return { canvas: own, files };
  }
  if (!parsed) {
    return undefined;
  }
  const ids = new Map(parsed.nodes.map(({ id }) => [id, crypto.randomUUID()]));
  const nodes = parsed.nodes.map((node) => {
    const place = {
      id: ids.get(node.id) ?? "",
      x: Math.round(node.x),
      y: Math.round(node.y),
      width: Math.round(node.width),
      height: Math.round(node.height),
      color: colorOf(node.color),
      parentId: null,
    };
    if (node.type === "group") {
      return { ...place, kind: "group", text: node.label.slice(0, 200) };
    }
    if (IMAGE.test(node.file)) {
      files.set(place.id, node.file);
      const src = attachmentPath(crypto.randomUUID());
      return { ...place, kind: "image", src, text: fileLabel(node.file).slice(0, 200) };
    }
    const words = node.text || fileLabel(node.file) || node.url;
    const shown = { text: words.slice(0, CANVAS_TEXT_MAX), textSize: "medium" };
    return { ...place, ...shown, kind: "shape", shape: "rounded", icon: null };
  });
  const edges = parsed.edges.flatMap((edge) => {
    const [source, target] = [ids.get(edge.fromNode), ids.get(edge.toNode)];
    if (!source || !target) {
      return [];
    }
    const ends = { start: "none", end: "arrow" };
    if (edge.fromEnd === "arrow") {
      ends.start = "arrow";
    }
    if (edge.toEnd === "none") {
      ends.end = "none";
    }
    return [
      {
        id: crypto.randomUUID(),
        source,
        target,
        sourceSide: edge.fromSide,
        targetSide: edge.toSide,
        text: edge.label.slice(0, 200),
        color: colorOf(edge.color),
        line: "solid",
        route: "curve",
        ...ends,
      },
    ];
  });
  return readCanvas({ nodes, edges }, files);
}
