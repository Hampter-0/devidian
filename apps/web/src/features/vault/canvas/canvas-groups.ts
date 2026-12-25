import {
  boundsOf,
  groupsFirst,
  placeOf,
  toFlowNode,
  withParent,
  type Drawing,
  type FlowNode,
} from "./canvas-model.js";

const ROOM = { side: 30, top: 30 };

// What can go in a new group: what is selected, but not what stays in a group that is selected too.
function looseIn(nodes: FlowNode[]) {
  const groups = new Set(
    nodes.filter(({ type, selected }) => type === "group" && selected).map(({ id }) => id),
  );
  return nodes.filter(
    ({ type, selected, parentId }) =>
      selected === true && type !== "group" && !groups.has(parentId ?? ""),
  );
}

export function canGroup({ nodes }: Drawing) {
  return looseIn(nodes).length > 0;
}

export function nextFigureName(nodes: FlowNode[]) {
  const names = new Set(nodes.map(({ data }) => data.item.text));
  let number = 1;
  while (names.has(`Figure ${String(number)}`)) {
    number += 1;
  }
  return `Figure ${String(number)}`;
}

// Draws a figure around what is selected.
export function grouped(drawing: Drawing): Drawing {
  const { nodes } = drawing;
  const chosen = looseIn(nodes);
  if (chosen.length === 0) {
    return drawing;
  }
  const { x, y, width, height } = boundsOf(chosen, nodes);
  const group = toFlowNode(
    {
      id: crypto.randomUUID(),
      kind: "group",
      text: nextFigureName(nodes),
      color: "gray",
      parentId: null,
      x: x - ROOM.side,
      y: y - ROOM.top,
      width: width + 2 * ROOM.side,
      height: height + ROOM.top + ROOM.side,
    },
    true,
  );
  const inside = nodes.map((node) => {
    if (!chosen.includes(node)) {
      return { ...node, selected: false };
    }
    return { ...withParent(node, group, nodes), selected: false };
  });
  const edges = drawing.edges.map((edge) => ({ ...edge, selected: false }));
  return { nodes: groupsFirst([group, ...inside]), edges };
}

// Takes the selected figures away and leaves what is in them.
export function ungrouped(drawing: Drawing): Drawing {
  const { nodes, edges } = drawing;
  const gone = new Set(
    nodes.filter(({ type, selected }) => type === "group" && selected).map(({ id }) => id),
  );
  return {
    nodes: nodes
      .filter(({ id }) => !gone.has(id))
      .map((node) => {
        if (!node.parentId || !gone.has(node.parentId)) {
          return node;
        }
        return { ...withParent(node, undefined, nodes), selected: true };
      }),
    edges: edges.filter(({ source, target }) => !gone.has(source) && !gone.has(target)),
  };
}

export type Order = "front" | "back" | "forward" | "backward";

// One step past the nearest thing that isn't selected.
function stepped(nodes: FlowNode[], by: 1 | -1) {
  const next = [...nodes];
  const places = next.map((_, index) => index);
  if (by === 1) {
    places.reverse();
  }
  for (const index of places) {
    const [node, other] = [next[index], next[index + by]];
    if (node?.selected && other && !other.selected) {
      next[index] = other;
      next[index + by] = node;
    }
  }
  return next;
}

export function reordered(drawing: Drawing, to: Order): Drawing {
  const chosen = drawing.nodes.filter(({ selected }) => selected);
  const others = drawing.nodes.filter(({ selected }) => !selected);
  const orders: Record<Order, () => FlowNode[]> = {
    front: () => [...others, ...chosen],
    back: () => [...chosen, ...others],
    forward: () => stepped(drawing.nodes, 1),
    backward: () => stepped(drawing.nodes, -1),
  };
  return { ...drawing, nodes: groupsFirst(orders[to]()) };
}

// Makes the selected figures as big as what is in them.
export function fitted(drawing: Drawing): Drawing {
  let { nodes } = drawing;
  for (const { id, type, selected } of nodes) {
    const inside = nodes.filter(({ parentId }) => parentId === id);
    if (type === "group" && selected && inside.length > 0) {
      const box = boundsOf(inside, nodes);
      const [x, y] = [box.x - ROOM.side, box.y - ROOM.top];
      nodes = nodes.map((node) => {
        if (node.id === id) {
          const width = box.width + 2 * ROOM.side;
          return { ...node, position: { x, y }, width, height: box.height + ROOM.top + ROOM.side };
        }
        if (node.parentId !== id) {
          return node;
        }
        const place = placeOf(node, drawing.nodes);
        return { ...node, position: { x: place.x - x, y: place.y - y } };
      });
    }
  }
  return { ...drawing, nodes };
}
