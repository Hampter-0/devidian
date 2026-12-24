import type { Vault } from "@devidian/shared";
import { describe, expect, it } from "vitest";
import { buildGraph, graphAround, type Graph } from "./graph-model.js";
import { startSimulation } from "./simulation.js";

const note = (id: string, tags: string[] = []) => ({
  id,
  title: id.toUpperCase(),
  folderId: null,
  level: "editor" as const,
  tags,
});

const vault: Vault = {
  id: "vault",
  home: { kind: "own", id: "jane", name: "Jane Doe" },
  full: true,
  level: "editor",
  folders: [],
  notes: [note("a", ["Hay"]), note("b", ["hay"]), note("c"), note("d")],
  properties: [],
  settings: null,
};

const links = [
  { from: "a", to: "B" },
  { from: "b", to: "a" },
  { from: "b", to: "c" },
  { from: "c", to: "Wheel" },
  { from: "c", to: "C" },
];

const all = { tags: true, missing: true, loose: true };
const ids = ({ nodes }: Graph) => nodes.map(({ id }) => id).sort();

describe("a graph", () => {
  it("has one line between two notes, and none to itself", () => {
    const graph = buildGraph(vault, links, { ...all, tags: false, missing: false });
    expect(graph.edges.map(({ source, target }) => [source, target])).toEqual([
      ["note:a", "note:b"],
      ["note:b", "note:c"],
    ]);
    expect(graph.nodes.map(({ size }) => size)).toEqual([1, 2, 1, 0]);
  });

  it("shows tags, notes that aren't there and loose notes when asked", () => {
    expect(ids(buildGraph(vault, links, all))).toEqual([
      "missing:wheel",
      "note:a",
      "note:b",
      "note:c",
      "note:d",
      "tag:hay",
    ]);
    const least = { tags: false, missing: false, loose: false };
    expect(ids(buildGraph(vault, links, least))).toEqual(["note:a", "note:b", "note:c"]);
  });

  it("goes a number of steps from a note", () => {
    const graph = buildGraph(vault, links, { ...all, tags: false });
    expect(ids(graphAround(graph, "note:a", 1))).toEqual(["note:a", "note:b"]);
    expect(ids(graphAround(graph, "note:a", 3))).toHaveLength(4);
    expect(ids(graphAround(graph, "note:d", 3))).toEqual(["note:d"]);
  });

  it("keeps notes apart and where they were", () => {
    const graph = buildGraph(vault, links, all);
    const simulation = startSimulation(graph, new Map());
    simulation.tick(300);
    const placed = simulation.nodes();
    for (const [index, one] of placed.entries()) {
      for (const other of placed.slice(index + 1)) {
        const apart = Math.hypot((one.x ?? 0) - (other.x ?? 0), (one.y ?? 0) - (other.y ?? 0));
        expect(apart).toBeGreaterThan(one.radius + other.radius);
      }
    }
    const places = new Map(placed.map(({ id, x, y }) => [id, { x, y }]));
    expect(startSimulation(graph, places).nodes()[0]).toMatchObject(places.get("note:a") ?? {});
  });
});
