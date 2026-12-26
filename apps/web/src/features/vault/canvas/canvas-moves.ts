import { shiftsTo, type Alignment } from "./align.js";
import {
  boundsOf,
  chosenPart,
  groupsFirst,
  placeOf,
  sizeOf,
  withPart,
  type Drawing,
  type FlowEdge,
  type FlowNode,
} from "./canvas-model.js";
import type { Place } from "./sketch-path.js";

export interface Box extends Place {
  width: number;
  height: number;
}

// While it goes on, nothing is saved.
export function shifted(drawing: Drawing, ids: Set<string>, by: Place, busy = false): Drawing {
  const nodes = drawing.nodes.map((node) => {
    // What is in a figure goes along by itself.
    if (!ids.has(node.id) || ids.has(node.parentId ?? "")) {
      return node;
    }
    const position = { x: node.position.x + by.x, y: node.position.y + by.y };
    return { ...node, position, dragging: busy };
  });
  return { ...drawing, nodes };
}

export function chosenNodeIds({ nodes }: Drawing) {
  return new Set(nodes.filter(({ selected }) => selected).map(({ id }) => id));
}

// Leaves a copy where the selected things are now, so that these can be dragged away.
export function withCopyLeft(drawing: Drawing): Drawing {
  const known = new Set([...drawing.nodes, ...drawing.edges].map(({ id }) => id));
  const { nodes, edges } = withPart(drawing, chosenPart(drawing), { x: 0, y: 0 });
  const chosen = new Set(
    [...drawing.nodes, ...drawing.edges].filter(({ selected }) => selected).map(({ id }) => id),
  );
  const kept = nodes.filter(({ id }) => known.has(id));
  const added = nodes.filter(({ id }) => !known.has(id));
  return {
    nodes: groupsFirst([...added, ...kept]).map((node) => ({
      ...node,
      selected: chosen.has(node.id),
    })),
    edges: edges.map((edge) => ({ ...edge, selected: chosen.has(edge.id) })),
  };
}

// How many of these lines have an end of their own.
function looseLines(lines: FlowEdge[], nodes: FlowNode[]) {
  const points = new Set(nodes.filter(({ type }) => type === "point").map(({ id }) => id));
  return lines.filter(({ source, target }) => points.has(source) || points.has(target)).length;
}

// Without what is in a selected figure, which goes along with that.
export function alignable({ nodes }: Drawing) {
  const chosen = nodes.filter(({ selected, type }) => selected && type !== "point");
  const ids = new Set(chosen.map(({ id }) => id));
  return chosen.filter(({ parentId }) => !ids.has(parentId ?? ""));
}

export function aligned(drawing: Drawing, to: Alignment): Drawing {
  const { nodes } = drawing;
  const chosen = alignable(drawing);
  const boxes = chosen.map(
    (node) => [node.id, { ...placeOf(node, nodes), ...sizeOf(node) }] as const,
  );
  const shifts = shiftsTo(new Map(boxes), to);
  return {
    ...drawing,
    nodes: nodes.map((node) => {
      const by = shifts.get(node.id);
      if (!by) {
        return node;
      }
      return { ...node, position: { x: node.position.x + by.x, y: node.position.y + by.y } };
    }),
  };
}

export function chosenBox({ nodes, edges }: Drawing): Box | undefined {
  const chosen = nodes.filter(({ selected }) => selected);
  const lines = edges.filter(({ selected }) => selected);
  const things = chosen.filter(({ type }) => type !== "point");
  if (things.length === 0 || things.length + looseLines(lines, chosen) < 2) {
    return undefined;
  }
  return boundsOf(chosen, nodes);
}

// Stretches what was selected in one box to fill another.
export function stretched(before: Drawing, from: Box, to: Box, busy: boolean): Drawing {
  const scale = { x: to.width / from.width, y: to.height / from.height };
  const ids = chosenNodeIds(before);
  const nodes = before.nodes.map((node): FlowNode => {
    const inside = node.parentId !== undefined && ids.has(node.parentId);
    if (!ids.has(node.id) && !inside) {
      return node;
    }
    const size = sizeOf(node);
    let changes: Partial<FlowNode> = { resizing: busy };
    if ("width" in node.data.item) {
      const next = { width: size.width * scale.x, height: size.height * scale.y };
      // This starts from how it was each time, so the size measured then has to go too.
      changes = { ...changes, ...next, measured: next };
    }
    if (inside) {
      const { x, y } = node.position;
      return { ...node, ...changes, position: { x: x * scale.x, y: y * scale.y } };
    }
    const place = placeOf(node, before.nodes);
    const parent = { x: place.x - node.position.x, y: place.y - node.position.y };
    const position = {
      x: to.x + (place.x - from.x) * scale.x - parent.x,
      y: to.y + (place.y - from.y) * scale.y - parent.y,
    };
    return { ...node, ...changes, position };
  });
  return { ...before, nodes };
}
