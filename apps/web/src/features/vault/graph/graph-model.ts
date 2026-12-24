import type { Vault, VaultLinks } from "@devidian/shared";

export type GraphKind = "note" | "missing" | "tag";

export interface GraphNode {
  id: string;
  kind: GraphKind;
  label: string;
  // The id of a note, the title of a missing one, or the tag.
  target: string;
  // How many others it is connected to.
  size: number;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
}

export interface Graph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface GraphOptions {
  tags: boolean;
  // Notes that are linked to, but aren't there.
  missing: boolean;
  // Notes without any line to another.
  loose: boolean;
}

export const noteNode = (id: string) => `note:${id}`;

// One line between two, whichever links to the other.
function edgeBetween(one: string, other: string): GraphEdge {
  const [source = one, target = other] = [one, other].sort();
  return { id: `${source} ${target}`, source, target };
}

function linkEdges(vault: Vault, links: VaultLinks, nodes: Map<string, GraphNode>, all: boolean) {
  const byTitle = new Map(vault.notes.map(({ id, title }) => [title.toLowerCase(), id]));
  return links.flatMap(({ from, to }) => {
    const found = byTitle.get(to.toLowerCase());
    if (found) {
      return [edgeBetween(noteNode(from), noteNode(found))];
    }
    if (!all) {
      return [];
    }
    const id = `missing:${to.toLowerCase()}`;
    if (!nodes.has(id)) {
      nodes.set(id, { id, kind: "missing", label: to, target: to, size: 0 });
    }
    return [edgeBetween(noteNode(from), id)];
  });
}

function tagEdges(vault: Vault, nodes: Map<string, GraphNode>) {
  return vault.notes.flatMap((note) =>
    note.tags.map((tag) => {
      const id = `tag:${tag.toLowerCase()}`;
      if (!nodes.has(id)) {
        nodes.set(id, { id, kind: "tag", label: `#${tag}`, target: tag, size: 0 });
      }
      return edgeBetween(noteNode(note.id), id);
    }),
  );
}

export function neighboursIn({ edges }: Graph) {
  const neighbours = new Map<string, Set<string>>();
  const add = (from: string, to: string) => {
    neighbours.set(from, (neighbours.get(from) ?? new Set()).add(to));
  };
  for (const { source, target } of edges) {
    add(source, target);
    add(target, source);
  }
  return neighbours;
}

export function buildGraph(vault: Vault, links: VaultLinks, options: GraphOptions): Graph {
  const nodes = new Map<string, GraphNode>(
    vault.notes.map(({ id, title }) => [
      noteNode(id),
      { id: noteNode(id), kind: "note", label: title, target: id, size: 0 },
    ]),
  );
  const found = linkEdges(vault, links, nodes, options.missing);
  if (options.tags) {
    found.push(...tagEdges(vault, nodes));
  }
  const known = found.filter(
    ({ source, target }) => source !== target && nodes.has(source) && nodes.has(target),
  );
  const edges = [...new Map(known.map((edge) => [edge.id, edge])).values()];
  const neighbours = neighboursIn({ nodes: [], edges });
  const sized = [...nodes.values()].map((node) => ({
    ...node,
    size: neighbours.get(node.id)?.size ?? 0,
  }));
  return { nodes: sized.filter(({ size }) => options.loose || size > 0), edges };
}

// What can be reached from a node in this many steps.
export function graphAround(graph: Graph, center: string, steps: number): Graph {
  const neighbours = neighboursIn(graph);
  const reached = new Set([center]);
  for (let step = 0; step < steps; step += 1) {
    for (const id of [...reached]) {
      neighbours.get(id)?.forEach((next) => reached.add(next));
    }
  }
  return {
    nodes: graph.nodes.filter(({ id }) => reached.has(id)),
    edges: graph.edges.filter(({ source, target }) => reached.has(source) && reached.has(target)),
  };
}
