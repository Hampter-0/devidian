import type { ELK, ElkNode, ElkExtendedEdge } from "elkjs/lib/elk-api.js";
import type { Graph, GraphLine, GraphPart } from "./graph.js";
import type { Look } from "./looks.js";
import { captionSize, lineLook, shapeSize, sizedLook, wordsSize } from "./measure.js";
import type { Scene, SceneLine } from "./scene.js";

let engine: Promise<ELK> | undefined;

// It is large, so it only comes along with the first diagram.
function getEngine() {
  engine ??= import("elkjs/lib/elk.bundled.js").then(({ default: Engine }) => new Engine());
  return engine;
}

const OPTIONS = {
  "elk.algorithm": "layered",
  "elk.hierarchyHandling": "INCLUDE_CHILDREN",
  "elk.edgeRouting": "ORTHOGONAL",
  "elk.json.shapeCoords": "ROOT",
  "elk.json.edgeCoords": "ROOT",
  "elk.padding": "[top=8,left=8,bottom=8,right=8]",
  "elk.spacing.nodeNode": "36",
  "elk.spacing.edgeNode": "20",
  "elk.spacing.edgeEdge": "14",
  "elk.spacing.componentComponent": "48",
  "elk.layered.spacing.nodeNodeBetweenLayers": "56",
  "elk.layered.spacing.edgeNodeBetweenLayers": "22",
  "elk.layered.spacing.edgeEdgeBetweenLayers": "14",
  "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES",
  "elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX",
};
const IN_GROUP = { "elk.padding": "[top=48,left=24,bottom=24,right=24]" };
const HANDS_OFF = 10;

export async function arranged(children: ElkNode[], edges: ElkExtendedEdge[], direction: string) {
  const elk = await getEngine();
  const layoutOptions = { ...OPTIONS, "elk.direction": direction.toUpperCase() };
  return elk.layout({ id: "", children, edges, layoutOptions });
}

function flat(nodes: ElkNode[] = []): ElkNode[] {
  return nodes.flatMap((node) => [node, ...flat(node.children)]);
}

// Puts the corners and the place of the words, once they are known, on the lines.
export function withRoutes(lines: SceneLine[], edges: ElkExtendedEdge[] = []): SceneLine[] {
  const known = new Map(edges.map((edge) => [edge.id, edge]));
  return lines.map((line) => {
    const edge = known.get(line.id);
    const section = edge?.sections?.[0];
    if (!section || line.route !== "elbow") {
      return line;
    }
    const points = [section.startPoint, ...(section.bendPoints ?? []), section.endPoint];
    const [label] = edge.labels ?? [];
    if (label?.x === undefined || label.y === undefined) {
      return { ...line, points };
    }
    const labelAt = {
      x: label.x + (label.width ?? 0) / 2,
      y: label.y + (label.height ?? 0) / 2,
    };
    return { ...line, points, labelAt };
  });
}

export function edgeOf(
  line: SceneLine,
  look: Look,
  source: string,
  target: string,
): ElkExtendedEdge {
  const edge: ElkExtendedEdge = { id: line.id, sources: [source], targets: [target] };
  if (!line.label) {
    return edge;
  }
  const { width, height } = wordsSize(line.label, sizedLook(look, line));
  const labels = [
    {
      text: line.label,
      width: width + HANDS_OFF,
      height: height + 4,
      layoutOptions: { "elk.edgeLabels.inline": "true", "elk.edgeLabels.placement": "CENTER" },
    },
  ];
  return { ...edge, labels };
}

const mark = (on: boolean) => {
  if (on) {
    return "arrow" as const;
  }
  return "none" as const;
};

export function lineOf(line: GraphLine): SceneLine {
  return {
    id: line.id,
    from: { key: line.from },
    to: { key: line.to },
    route: line.style,
    label: line.label,
    start: mark(line.connector.start),
    end: mark(line.connector.end),
    dashed: line.connector.dashed,
    color: line.color,
    pixels: line.pixels,
    wrap: line.wrap,
  };
}

function isInside(key: string, frame: string, parts: Map<string, GraphPart>): boolean {
  const parent = parts.get(key)?.parent;
  return parent !== undefined && (parent === frame || isInside(parent, frame, parts));
}

export async function layoutGraph(graph: Graph, pictures: boolean): Promise<Scene> {
  const parts = new Map(graph.parts.map((part) => [part.key, part]));
  const sizeOf = (part: GraphPart) => {
    if (pictures && part.look.icon && !part.look.shape) {
      return captionSize(part);
    }
    return shapeSize(part);
  };
  const sized = new Map(
    graph.parts.filter(({ isGroup }) => !isGroup).map((part) => [part.key, sizeOf(part)]),
  );
  const childrenOf = (parent?: string): ElkNode[] =>
    graph.parts
      .filter((part) => part.parent === parent)
      .map(({ key, look }) => {
        const block = sized.get(key);
        if (block) {
          return { id: key, width: block.width, height: block.height };
        }
        const minimum = wordsSize(look.label, { ...look, wrap: false }).width + 64;
        return {
          id: key,
          children: childrenOf(key),
          layoutOptions: {
            ...IN_GROUP,
            "elk.nodeSize.constraints": "MINIMUM_SIZE",
            "elk.nodeSize.minimum": `(${String(minimum)},72)`,
          },
        };
      });
  const lines = graph.lines.map(lineOf);
  // A line from a group to what is in it can't be arranged, and is drawn afterwards.
  const edges = lines.flatMap((line, index) => {
    const { from, to, wrap } = graph.lines[index] ?? { from: "", to: "", wrap: true };
    if (isInside(from, to, parts) || isInside(to, from, parts)) {
      return [];
    }
    return [edgeOf(line, lineLook(parts.get(from)?.look, wrap), from, to)];
  });
  const done = await arranged(childrenOf(), edges, graph.settings.direction);
  const scene: Scene = { frames: [], blocks: [], lines: [], bars: [], loose: true };
  for (const { id, x = 0, y = 0, width = 0, height = 0 } of flat(done.children)) {
    const block = sized.get(id);
    const part = parts.get(id);
    if (block) {
      scene.blocks.push({ ...block, x, y });
    } else if (part) {
      const { look, parent } = part;
      scene.frames.push({ key: id, look, parent, kind: "group", x, y, width, height });
    }
  }
  return { ...scene, lines: withRoutes(lines, done.edges), legend: graph.legend };
}
