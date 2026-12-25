import type { Drawing, FlowNode } from "./canvas-model.js";

const bundlesOf = ({ data }: FlowNode) => data.item.bundles ?? [];

function withBundles(node: FlowNode, bundles: string[]): FlowNode {
  let kept: string[] | undefined = bundles;
  if (bundles.length === 0) {
    kept = undefined;
  }
  return { ...node, data: { item: { ...node.data.item, bundles: kept } } };
}

// Selecting a part of a bundle selects the whole of it.
export function wholeBundles(nodes: FlowNode[]) {
  const chosen = new Set(
    nodes.filter(({ selected }) => selected).flatMap((node) => bundlesOf(node).at(-1) ?? []),
  );
  if (chosen.size === 0) {
    return nodes;
  }
  return nodes.map((node) => {
    if (node.selected || !chosen.has(bundlesOf(node).at(-1) ?? "")) {
      return node;
    }
    return { ...node, selected: true };
  });
}

export function canBundle({ nodes }: Drawing) {
  const chosen = nodes.filter(({ selected }) => selected);
  const outer = new Set(chosen.map((node) => bundlesOf(node).at(-1) ?? node.id));
  return outer.size > 1;
}

export function canUnbundle({ nodes }: Drawing) {
  return nodes.some((node) => node.selected && bundlesOf(node).length > 0);
}

export function bundled(drawing: Drawing): Drawing {
  if (!canBundle(drawing)) {
    return drawing;
  }
  const id = crypto.randomUUID();
  const nodes = drawing.nodes.map((node) => {
    if (!node.selected) {
      return node;
    }
    return withBundles(node, [...bundlesOf(node), id]);
  });
  return { ...drawing, nodes };
}

export function unbundled(drawing: Drawing): Drawing {
  const nodes = drawing.nodes.map((node) => {
    if (!node.selected) {
      return node;
    }
    return withBundles(node, bundlesOf(node).slice(0, -1));
  });
  return { ...drawing, nodes };
}
