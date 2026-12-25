import type { CanvasEdge } from "@devidian/shared";
import {
  intoGroups,
  tidied,
  toFlowEdge,
  toFlowNode,
  unselected,
  withPoints,
  type Drawing,
  type FlowEdge,
  type FlowNode,
} from "./canvas-model.js";
import { newEdge } from "./new-items.js";
import type { Place } from "./sketch-path.js";

// A line ends at a side of something, or in an empty place.
export type LineEnd = { node: string; side: string } | Place;

export const LOOSE = "any";

function pointAt({ x, y }: Place) {
  const id = crypto.randomUUID();
  const place = { x: Math.round(x), y: Math.round(y), parentId: null };
  return toFlowNode({ id, kind: "point", color: "default", text: "", ...place });
}

const joined = (nodes: FlowNode[], added: FlowNode[]) =>
  intoGroups(nodes, new Set(added.map(({ id }) => id)));

function tie(end: LineEnd) {
  if ("node" in end) {
    return { node: end.node, side: end.side, added: [] };
  }
  const point = pointAt(end);
  return { node: point.id, side: LOOSE, added: [point] };
}

export function withLine(
  drawing: Drawing,
  from: LineEnd,
  to: LineEnd,
  end: CanvasEdge["end"],
): Drawing {
  const [source, target] = [tie(from), tie(to)];
  const ends = {
    source: source.node,
    sourceHandle: source.side,
    target: target.node,
    targetHandle: target.side,
  };
  const { nodes, edges } = unselected(drawing);
  const added = [...source.added, ...target.added];
  return withPoints({
    nodes: joined([...nodes, ...added], added),
    edges: [...edges, toFlowEdge(newEdge(ends, end), true)],
  });
}

// Lets go of one end of a line in an empty place.
export function withLooseEnd(
  drawing: Drawing,
  edge: FlowEdge,
  end: "source" | "target",
  place: Place,
): Drawing {
  const point = pointAt(place);
  const edges = drawing.edges.map((each) => {
    if (each.id !== edge.id) {
      return each;
    }
    return { ...each, [end]: point.id, [`${end}Handle`]: LOOSE };
  });
  return withPoints(tidied({ nodes: joined([...drawing.nodes, point], [point]), edges }));
}
