import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationNodeDatum,
} from "d3-force";
import type { Graph, GraphNode } from "./graph-model.js";

export interface PlacedNode extends SimulationNodeDatum {
  id: string;
  radius: number;
}

export type Place = Pick<PlacedNode, "x" | "y">;

export function radiusOf({ size }: GraphNode) {
  return Math.min(5 + Math.sqrt(size) * 2, 18);
}

// Pulls connected nodes together and pushes the others apart. Nodes that were there stay close to
// where they were.
export function startSimulation({ nodes, edges }: Graph, places: Map<string, Place>) {
  const placed: PlacedNode[] = nodes.map((node) => ({
    ...places.get(node.id),
    id: node.id,
    radius: radiusOf(node),
  }));
  const links = edges.map(({ source, target }) => ({ source, target }));
  const simulation = forceSimulation(placed)
    .force(
      "links",
      forceLink<PlacedNode, (typeof links)[number]>(links)
        .id(({ id }) => id)
        .distance(110),
    )
    .force("apart", forceManyBody().strength(-420).distanceMax(500))
    .force("x", forceX(0).strength(0.06))
    .force("y", forceY(0).strength(0.06))
    .force(
      "room",
      forceCollide<PlacedNode>(({ radius }) => radius + 16),
    )
    .stop();
  if (nodes.every(({ id }) => places.has(id))) {
    simulation.alpha(0.2);
  }
  return simulation;
}

export type GraphSimulation = ReturnType<typeof startSimulation>;

// How far to zoom and move to show everything, for a view of this size.
export function fitTo(placed: PlacedNode[], width: number, height: number) {
  const edge = (axis: "x" | "y", sign: number) =>
    Math.max(0, ...placed.map((node) => sign * (node[axis] ?? 0) + node.radius + 24));
  const [left, right] = [-edge("x", -1), edge("x", 1)];
  const [top, bottom] = [-edge("y", -1), edge("y", 1)];
  const scale = Math.min(width / (right - left || 1), height / (bottom - top || 1), 1.5);
  return {
    scale,
    x: width / 2 - (scale * (left + right)) / 2,
    y: height / 2 - (scale * (top + bottom)) / 2,
  };
}
