import {
  boundsOf,
  groupsFirst,
  toFlowNode,
  withParent,
  type Drawing,
  type FlowNode,
} from "./canvas-model.js";

const ROOM = { side: 30, top: 50 };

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

// Draws a group around what is selected.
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
      text: "Group",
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

// Takes the selected groups away and leaves what is in them.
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

export function reordered(drawing: Drawing, to: "front" | "back"): Drawing {
  const chosen = drawing.nodes.filter(({ selected }) => selected);
  const others = drawing.nodes.filter(({ selected }) => !selected);
  if (to === "front") {
    return { ...drawing, nodes: groupsFirst([...others, ...chosen]) };
  }
  return { ...drawing, nodes: groupsFirst([...chosen, ...others]) };
}
