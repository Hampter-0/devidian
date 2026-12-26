import type { CanvasEdge, CanvasNode } from "@devidian/shared";
import type { PropChanges } from "./diagrams/edit/code-words.js";
import type { Drawing } from "./canvas-model.js";

// What of each thing is about how it looks.
const OF_KIND: Record<CanvasNode["kind"], string[]> = {
  shape: [
    "color",
    "empty",
    "stroke",
    "fill",
    "effect",
    "lineWidth",
    "dashed",
    "textSize",
    "font",
    "align",
  ],
  text: ["color", "textSize", "font", "align"],
  icon: ["color", "textSize", "font"],
  sketch: ["color", "brush", "lineWidth"],
  code: ["color", "textSize"],
  group: ["color"],
  table: ["color"],
  device: ["color"],
  image: [],
  point: [],
  diagram: [],
};
const OF_LINE = ["color", "line", "route", "lineWidth", "textSize", "font", "start", "end"];
const OF_PART = ["color", "shape", "textsize", "colormode", "stylemode", "typeface"];

type Style = Record<string, unknown>;

interface Copied {
  item?: Style;
  line?: Style;
  part?: Record<string, string>;
}

let copied: Copied = {};

function taken(from: object, names: string[]): Style {
  // One that isn't set goes along too, so that it is taken away from the other.
  return Object.fromEntries(names.map((name) => [name, (from as Style)[name]]));
}

export function copyStyle({ nodes, edges }: Drawing) {
  const node = nodes.find(({ selected, type }) => selected && type !== "point")?.data.item;
  const line = edges.find(({ selected }) => selected)?.data?.item;
  copied = {
    item: node && taken(node, OF_KIND[node.kind]),
    line: line && taken(line, OF_LINE),
  };
}

export function copyPartStyle(props: Record<string, string>) {
  copied = { part: props };
}

function allowed(style: Style | undefined, names: string[]) {
  const known = Object.entries(style ?? {}).filter(([name]) => names.includes(name));
  return Object.fromEntries(known);
}

const withoutEmpty = <T extends object>(item: T) =>
  Object.fromEntries(Object.entries(item).filter(([, value]) => value !== undefined)) as T;

export function withStyle(item: CanvasNode): CanvasNode {
  return withoutEmpty({ ...item, ...allowed(copied.item, OF_KIND[item.kind]) });
}

export function withLineStyle(line: CanvasEdge): CanvasEdge {
  return withoutEmpty({ ...line, ...allowed(copied.line, OF_LINE) });
}

export function partStyle(): PropChanges {
  const { part } = copied;
  if (!part) {
    return {};
  }
  return Object.fromEntries(OF_PART.map((name) => [name, part[name]]));
}

export const hasStyle = () => Object.values(copied).some((style) => style !== undefined);
