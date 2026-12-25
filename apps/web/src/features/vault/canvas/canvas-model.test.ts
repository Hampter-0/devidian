import type { Canvas, CanvasNode } from "@devidian/shared";
import { describe, expect, it } from "vitest";
import { createHistory } from "./canvas-history.js";
import { grouped, reordered, ungrouped } from "./canvas-groups.js";
import {
  chosenPart,
  intoGroups,
  toCanvas,
  toDrawing,
  withoutChosen,
  withPart,
  type Drawing,
} from "./canvas-model.js";
import { newEdge } from "./new-items.js";

function shape(id: string, x: number, y: number, parentId: string | null = null): CanvasNode {
  return {
    id,
    x,
    y,
    parentId,
    kind: "shape",
    shape: "rounded",
    icon: null,
    text: id,
    textSize: "medium",
    color: "blue",
    width: 100,
    height: 50,
  };
}

const group: CanvasNode = {
  id: "g",
  x: 200,
  y: 100,
  parentId: null,
  kind: "group",
  text: "Backend",
  color: "gray",
  width: 300,
  height: 200,
};
const line = (source: string, target: string) =>
  newEdge({ source, target, sourceHandle: "right", targetHandle: "left" });
const canvas: Canvas = {
  nodes: [shape("a", 0, 0), group, shape("b", 20, 40, "g")],
  edges: [line("a", "b")],
};

const select = ({ nodes, edges }: Drawing, ...ids: string[]): Drawing => ({
  nodes: nodes.map((node) => ({ ...node, selected: ids.includes(node.id) })),
  edges,
});
const placeIn = (drawing: Drawing, id: string) => {
  const found = toCanvas(drawing).nodes.find((node) => node.id === id);
  return found && [found.x, found.y, found.parentId];
};

describe("a drawing", () => {
  it("is the same after a round trip, with groups first", () => {
    const back = toCanvas(toDrawing(canvas));
    expect(back.nodes.map(({ id }) => id)).toEqual(["g", "a", "b"]);
    expect(back.edges).toEqual(canvas.edges);
    expect(toCanvas(toDrawing(back))).toEqual(back);
  });

  it("puts a shape in the group it is dropped on, and out again", () => {
    const drawing = toDrawing({ nodes: [shape("a", 250, 150), group], edges: [] });
    const inside = { ...drawing, nodes: intoGroups(drawing.nodes, new Set(["a"])) };
    expect(placeIn(inside, "a")).toEqual([50, 50, "g"]);
    const moved = inside.nodes.map((node) => {
      if (node.id !== "a") {
        return node;
      }
      return { ...node, position: { x: 400, y: 0 } };
    });
    const outside = { nodes: intoGroups(moved, new Set(["a"])), edges: [] };
    expect(placeIn(outside, "a")).toEqual([600, 100, null]);
  });

  it("groups and ungroups without moving anything", () => {
    const made = grouped(select(toDrawing(canvas), "a", "b"));
    const id = made.nodes.find(({ selected }) => selected)?.id ?? "";
    expect(toCanvas(made).nodes.filter(({ parentId }) => parentId === id)).toHaveLength(2);
    expect(placeIn(made, id)?.slice(0, 2)).toEqual([-30, -30]);
    const loose = ungrouped(made);
    expect(placeIn(loose, "a")).toEqual([0, 0, null]);
    expect(placeIn(loose, "b")).toEqual([220, 140, null]);
  });

  it("keeps a selected group as it is when the rest gets grouped", () => {
    const made = grouped(select(toDrawing(canvas), "a", "b", "g"));
    expect(placeIn(made, "b")).toEqual([20, 40, "g"]);
  });

  it("deletes a group with what is in it, and the lines to that", () => {
    const left = toCanvas(withoutChosen(select(toDrawing(canvas), "g")));
    expect(left.nodes.map(({ id }) => id)).toEqual(["a"]);
    expect(left.edges).toEqual([]);
  });

  it("copies a part with new names and the lines inside it", () => {
    const drawing = select(toDrawing(canvas), "a", "g");
    const after = toCanvas(withPart(drawing, chosenPart(drawing), { x: 20, y: 20 }));
    expect(after.nodes).toHaveLength(6);
    expect(new Set(after.nodes.map(({ id }) => id)).size).toBe(6);
    expect(after.edges).toHaveLength(2);
    const alone = chosenPart(select(toDrawing(canvas), "b"));
    expect(alone.nodes).toMatchObject([{ x: 220, y: 140, parentId: null }]);
    expect(alone.edges).toEqual([]);
  });

  it("changes what lies on top, but never under a group", () => {
    const front = reordered(select(toDrawing(canvas), "a"), "front");
    expect(front.nodes.map(({ id }) => id)).toEqual(["g", "b", "a"]);
    const back = reordered(select(front, "a"), "back");
    expect(back.nodes.map(({ id }) => id)).toEqual(["g", "a", "b"]);
  });
});

describe("a new line", () => {
  it("counts rows between columns and is an arrow elsewhere", () => {
    expect(line("a", "b")).toMatchObject({ start: "none", end: "arrow" });
    const ends = { source: "a", target: "b", sourceHandle: "c1:right", targetHandle: "c2:left" };
    expect(newEdge(ends)).toMatchObject({ start: "many", end: "one" });
  });
});

describe("the history", () => {
  it("goes back and forth, and forgets what was undone after a change", () => {
    const history = createHistory("1");
    expect(history.record("1")).toBe(false);
    history.record("2");
    history.record("3");
    expect(history.undo()).toBe("2");
    expect(history.record("2")).toBe(false);
    expect(history.redo()).toBe("3");
    history.undo();
    history.record("4");
    expect(history.getState()).toEqual({ canUndo: true, canRedo: false });
    expect(history.redo()).toBeUndefined();
  });
});
