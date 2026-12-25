import {
  CANVAS_TEXT_MAX,
  canvasSchema,
  type Canvas,
  type CanvasColor,
  type CanvasEdge,
  type CanvasNode,
} from "@devidian/shared";
import { z } from "zod";

// An open format for drawings, https://jsoncanvas.org. It knows less than a canvas here, so the
// whole thing goes along under a name of its own for when it comes back.
const OWN = "devidian";

const COLORS: Partial<Record<CanvasColor, string>> = {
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
const FALLBACK = { width: 260, height: 160 };

function textOf(node: CanvasNode) {
  if (node.kind === "code") {
    return `\`\`\`${node.language}\n${node.text}\n\`\`\``;
  }
  if (node.kind === "table") {
    const rows = node.columns.map(({ text, type }) => `- ${text} ${type}`.trimEnd());
    return [`**${node.text}**`, ...rows].join("\n");
  }
  return node.text;
}

const sideOf = (side: string) => side.split(":").at(-1);

export function toJsonCanvas(canvas: Canvas) {
  const byId = new Map(canvas.nodes.map((node) => [node.id, node]));
  const nodes = canvas.nodes.map((node) => {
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
      color: COLORS[node.color],
    };
    if (node.kind === "group") {
      return { ...place, type: "group", label: node.text };
    }
    return { ...place, type: "text", text: textOf(node) };
  });
  const end = (kind: CanvasEdge["end"]) => {
    if (kind === "none") {
      return "none";
    }
    return "arrow";
  };
  const edges = canvas.edges.map((edge) => ({
    id: edge.id,
    fromNode: edge.source,
    fromSide: sideOf(edge.sourceSide),
    fromEnd: end(edge.start),
    toNode: edge.target,
    toSide: sideOf(edge.targetSide),
    toEnd: end(edge.end),
    color: COLORS[edge.color],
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
  const found = Object.entries(COLORS).find(([, code]) => code === color)?.[0];
  return (found as CanvasColor | undefined) ?? "gray";
}

function fileLabel(path: string) {
  const name = path.split("/").at(-1) ?? "";
  return name.replace(/\.(md|canvas)$/i, "");
}

// Undefined for a file that isn't a drawing.
export function fromJsonCanvas(json: string): Canvas | undefined {
  let values: unknown;
  try {
    values = JSON.parse(json);
  } catch {
    return undefined;
  }
  const own = z.object({ [OWN]: canvasSchema }).safeParse(values).data?.[OWN];
  if (own) {
    return own;
  }
  const parsed = jsonCanvasSchema.safeParse(values).data;
  if (!parsed) {
    return undefined;
  }
  const ids = new Map(parsed.nodes.map(({ id }) => [id, crypto.randomUUID()]));
  const nodes = parsed.nodes.map((node) => {
    const place = {
      id: ids.get(node.id),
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
  return canvasSchema.safeParse({ nodes, edges }).data;
}
