import type { Canvas, CanvasEdge, CanvasNode } from "@devidian/shared";
import type { Edge, Node } from "@xyflow/react";

export type FlowNode = Node<{ item: CanvasNode }, CanvasNode["kind"]>;
export type FlowEdge = Edge<{ item: CanvasEdge }, "line">;

export interface Drawing {
  nodes: FlowNode[];
  edges: FlowEdge[];
}

export const GRID = 10;

const isEqual = (one: unknown, other: unknown) => JSON.stringify(one) === JSON.stringify(other);

export function toFlowNode(item: CanvasNode, selected = false): FlowNode {
  const node: FlowNode = {
    id: item.id,
    type: item.kind,
    position: { x: item.x, y: item.y },
    parentId: item.parentId ?? undefined,
    selected,
    data: { item },
  };
  if (item.kind === "point") {
    // It only shows as the end of its line, which is what you pull.
    node.className = "pointer-events-none";
    node.focusable = false;
  }
  if (item.kind === "group") {
    // The library draws a box and colours the words of what it calls a group.
    node.className = "border-0 bg-transparent p-0 text-text";
  }
  if ("width" in item) {
    return { ...node, width: item.width, height: item.height };
  }
  return node;
}

export function toFlowEdge(item: CanvasEdge, selected = false): FlowEdge {
  return {
    id: item.id,
    type: "line",
    source: item.source,
    target: item.target,
    sourceHandle: item.sourceSide,
    targetHandle: item.targetSide,
    selected,
    data: { item },
  };
}

// A group has to come before what is in it, and lies under everything else.
export function groupsFirst(nodes: FlowNode[]) {
  return [
    ...nodes.filter(({ type }) => type === "group"),
    ...nodes.filter(({ type }) => type !== "group"),
  ];
}

export function toDrawing({ nodes, edges }: Canvas): Drawing {
  return {
    nodes: groupsFirst(nodes.map((node) => toFlowNode(node))),
    edges: edges.map((edge) => toFlowEdge(edge)),
  };
}

export function itemOf({ data, position, parentId, width, height }: FlowNode): CanvasNode {
  const place = {
    x: Math.round(position.x),
    y: Math.round(position.y),
    parentId: parentId ?? null,
  };
  const { item } = data;
  if (!("width" in item)) {
    return { ...item, ...place };
  }
  return {
    ...item,
    ...place,
    width: Math.round(width ?? item.width),
    height: Math.round(height ?? item.height),
  };
}

export function withItem(node: FlowNode, item: CanvasNode): FlowNode {
  if (!("width" in item)) {
    return { ...node, data: { item } };
  }
  return { ...node, data: { item }, width: item.width, height: item.height };
}

function lineOf({ data, source, target, sourceHandle, targetHandle }: FlowEdge): CanvasEdge[] {
  if (!data) {
    return [];
  }
  const sides = { sourceSide: sourceHandle ?? "", targetSide: targetHandle ?? "" };
  return [{ ...data.item, source, target, ...sides }];
}

export function toCanvas({ nodes, edges }: Drawing): Canvas {
  return { nodes: nodes.map(itemOf), edges: edges.flatMap(lineOf) };
}

export function sizeOf({ type, width, height, measured }: FlowNode) {
  if (type === "point") {
    return { width: 0, height: 0 };
  }
  return { width: width ?? measured?.width ?? 200, height: height ?? measured?.height ?? 100 };
}

export function placeOf(node: FlowNode, nodes: FlowNode[]) {
  const parent = nodes.find(({ id }) => id === node.parentId);
  return {
    x: node.position.x + (parent?.position.x ?? 0),
    y: node.position.y + (parent?.position.y ?? 0),
  };
}

export function boundsOf(chosen: FlowNode[], nodes: FlowNode[]) {
  const boxes = chosen.map((node) => ({ ...placeOf(node, nodes), ...sizeOf(node) }));
  const x = Math.min(...boxes.map((box) => box.x));
  const y = Math.min(...boxes.map((box) => box.y));
  return {
    x,
    y,
    width: Math.max(...boxes.map((box) => box.x + box.width)) - x,
    height: Math.max(...boxes.map((box) => box.y + box.height)) - y,
  };
}

// Puts a node in another group, or in none, without moving it on the screen.
export function withParent(node: FlowNode, parent: FlowNode | undefined, nodes: FlowNode[]) {
  const { x, y } = placeOf(node, nodes);
  return {
    ...node,
    parentId: parent?.id,
    position: { x: x - (parent?.position.x ?? 0), y: y - (parent?.position.y ?? 0) },
  };
}

// Whatever has its middle in a group belongs to it; the smallest one wins.
export function intoGroups(nodes: FlowNode[], moved: Set<string>) {
  const groups = nodes
    .filter(({ type }) => type === "group")
    .sort((a, b) => sizeOf(a).width * sizeOf(a).height - sizeOf(b).width * sizeOf(b).height);
  return nodes.map((node) => {
    if (node.type === "group" || !moved.has(node.id)) {
      return node;
    }
    const { x, y } = placeOf(node, nodes);
    const { width, height } = sizeOf(node);
    const middle = { x: x + width / 2, y: y + height / 2 };
    const parent = groups.find((group) => {
      const size = sizeOf(group);
      const right = group.position.x + size.width;
      const bottom = group.position.y + size.height;
      return (
        middle.x >= group.position.x &&
        middle.x <= right &&
        middle.y >= group.position.y &&
        middle.y <= bottom
      );
    });
    if (parent?.id === node.parentId) {
      return node;
    }
    return withParent(node, parent, nodes);
  });
}

// A group takes along what is in it.
export function chosenIds({ nodes }: Drawing) {
  const selected = new Set(nodes.filter((node) => node.selected).map(({ id }) => id));
  const inside = nodes.filter(({ parentId }) => parentId !== undefined && selected.has(parentId));
  return new Set([...selected, ...inside.map(({ id }) => id)]);
}

// A loose end is selected together with its line.
export function withPoints({ nodes, edges }: Drawing): Drawing {
  const chosen = new Set(
    edges.filter(({ selected }) => selected).flatMap(({ source, target }) => [source, target]),
  );
  return {
    nodes: nodes.map((node) => {
      if (node.type !== "point" || (node.selected ?? false) === chosen.has(node.id)) {
        return node;
      }
      return { ...node, selected: chosen.has(node.id) };
    }),
    edges,
  };
}

// A loose end is only there for its line.
export function tidied(drawing: Drawing): Drawing {
  const used = new Set(drawing.edges.flatMap(({ source, target }) => [source, target]));
  const nodes = drawing.nodes.filter(({ id, type }) => type !== "point" || used.has(id));
  if (nodes.length === drawing.nodes.length) {
    return drawing;
  }
  return { ...drawing, nodes };
}

export function withoutChosen(drawing: Drawing): Drawing {
  const gone = chosenIds(drawing);
  return tidied({
    nodes: drawing.nodes.filter(({ id }) => !gone.has(id)),
    edges: drawing.edges.filter(
      (edge) => !edge.selected && !gone.has(edge.source) && !gone.has(edge.target),
    ),
  });
}

// The selected part as a canvas of its own. A selected line brings its loose ends.
export function chosenPart(drawing: Drawing): Canvas {
  const ids = chosenIds(drawing);
  const points = new Set(drawing.nodes.filter(({ type }) => type === "point").map(({ id }) => id));
  for (const { selected, source, target } of drawing.edges) {
    const ends = [source, target];
    if (selected && ends.every((id) => ids.has(id) || points.has(id))) {
      ends.forEach((id) => ids.add(id));
    }
  }
  const nodes = drawing.nodes
    .filter(({ id }) => ids.has(id))
    .map((node) => {
      if (node.parentId && !ids.has(node.parentId)) {
        return withParent(node, undefined, drawing.nodes);
      }
      return node;
    });
  const edges = drawing.edges.filter(({ source, target }) => ids.has(source) && ids.has(target));
  return toCanvas({ nodes, edges });
}

// Adds a copy of a part, moved a little and selected instead of what was.
export function withPart(drawing: Drawing, part: Canvas, by: { x: number; y: number }): Drawing {
  const ids = new Map(part.nodes.map(({ id }) => [id, crypto.randomUUID()]));
  const bundles = new Map(
    part.nodes.flatMap((item) => item.bundles ?? []).map((id) => [id, crypto.randomUUID()]),
  );
  const added = part.nodes.map((item) => {
    const parentId = ids.get(item.parentId ?? "") ?? null;
    const copy = {
      ...item,
      id: ids.get(item.id) ?? "",
      parentId,
      bundles: item.bundles?.map((id) => bundles.get(id) ?? id),
    };
    if (parentId) {
      return toFlowNode(copy);
    }
    return toFlowNode({ ...copy, x: item.x + by.x, y: item.y + by.y }, true);
  });
  const lines = part.edges.map((item) =>
    toFlowEdge({
      ...item,
      id: crypto.randomUUID(),
      source: ids.get(item.source) ?? "",
      target: ids.get(item.target) ?? "",
    }),
  );
  const { nodes, edges } = unselected(drawing);
  return { nodes: groupsFirst([...nodes, ...added]), edges: [...edges, ...lines] };
}

export function unselected({ nodes, edges }: Drawing): Drawing {
  return {
    nodes: nodes.map((node) => ({ ...node, selected: false })),
    edges: edges.map((edge) => ({ ...edge, selected: false })),
  };
}

const isMoving = ({ dragging, resizing }: FlowNode) => dragging === true || resizing === true;

export const isBusy = ({ nodes }: Drawing) => nodes.some(isMoving);

// What the canvas has now, together with what was only just changed here. Without that, `known`
// is how it was before.
function together<Part extends { id: string }, Item extends { id: string }>(
  before: Part[],
  items: Item[],
  known: Item[],
  make: (item: Item, old: Part | undefined) => Part,
) {
  const parts = new Map(before.map((part) => [part.id, part]));
  const written = new Map(known.map((item) => [item.id, item]));
  const there = new Set([...items, ...known].map(({ id }) => id));
  return [
    ...items.map((item) => {
      const old = parts.get(item.id);
      if (old && isEqual(written.get(item.id), item)) {
        return old;
      }
      return make(item, old);
    }),
    ...before.filter(({ id }) => !there.has(id)),
  ];
}

// The canvas after someone else changed it, with what you selected and hold as it is.
export function redrawn(before: Drawing, canvas: Canvas, known: Canvas): Drawing {
  const nodes = together(before.nodes, canvas.nodes, known.nodes, (item, old) => {
    if (old && isMoving(old)) {
      return old;
    }
    return { ...toFlowNode(item, old?.selected), measured: old?.measured };
  });
  const ids = new Set(nodes.map(({ id }) => id));
  const edges = together(before.edges, canvas.edges, known.edges, (item, old) =>
    toFlowEdge(item, old?.selected),
  );
  return {
    nodes: groupsFirst(nodes),
    edges: edges.filter(({ source, target }) => ids.has(source) && ids.has(target)),
  };
}
