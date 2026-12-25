import { longestRise } from "./longest-rise.js";
import type { Canvas, CanvasNode } from "@devidian/shared";
import { describe, expect, it } from "vitest";
import { applyUpdate, Doc, encodeStateAsUpdate } from "yjs";
import { redrawn, toCanvas, toDrawing } from "./canvas-model.js";
import { newEdge, newShape } from "./new-items.js";
import { createSharedCanvas, seedCanvas } from "./shared-canvas.js";

const shape = (id: string, x = 0): CanvasNode => ({
  ...newShape({}),
  id,
  x,
  y: 0,
  parentId: null,
});

const canvasOf = (...nodes: CanvasNode[]): Canvas => ({ nodes, edges: [] });
const ids = ({ nodes }: Canvas) => nodes.map(({ id }) => id).join("");

// Two people who have the same canvas open; `meet` lets them hear from each other.
function setUp(start: Canvas) {
  const [mine, theirs] = [new Doc(), new Doc()];
  seedCanvas(mine, start);
  const meet = () => {
    applyUpdate(theirs, encodeStateAsUpdate(mine));
    applyUpdate(mine, encodeStateAsUpdate(theirs));
  };
  meet();
  return { me: createSharedCanvas(mine), them: createSharedCanvas(theirs), meet };
}

describe("a canvas people draw on together", () => {
  it("keeps what both of them did", () => {
    const start = canvasOf(shape("a"), shape("b"));
    const { me, them, meet } = setUp(start);
    me.write(start, canvasOf(shape("a", 50), shape("b"), shape("c")));
    them.write(start, canvasOf(shape("a"), shape("b", 70), shape("d")));
    meet();
    expect(me.read()).toEqual(them.read());
    const { nodes } = me.read();
    expect(nodes.map(({ id }) => id).sort()).toEqual(["a", "b", "c", "d"]);
    expect(nodes.find(({ id }) => id === "a")?.x).toBe(50);
    expect(nodes.find(({ id }) => id === "b")?.x).toBe(70);
  });

  it("undoes only your own changes", () => {
    const start = canvasOf(shape("a"));
    const { me, them, meet } = setUp(start);
    expect(me.getHistory()).toEqual({ canUndo: false, canRedo: false });
    me.write(start, canvasOf(shape("a", 50)));
    them.write(start, canvasOf(shape("a"), shape("b")));
    meet();
    me.undo();
    expect(ids(me.read())).toBe("ab");
    expect(me.read().nodes[0]?.x).toBe(0);
    expect(me.getHistory()).toEqual({ canUndo: false, canRedo: true });
    me.redo();
    expect(me.read().nodes[0]?.x).toBe(50);
  });

  it("changes what lies on top without touching the rest", () => {
    const [a, b, c] = [shape("a"), shape("b"), shape("c")];
    const start = canvasOf(a, b, c);
    const { me, them, meet } = setUp(start);
    me.write(start, canvasOf(c, a, b));
    them.write(start, canvasOf(shape("a", 30), b, c));
    meet();
    expect(ids(me.read())).toBe("cab");
    me.write(me.read(), canvasOf(a, b, c));
    expect(ids(me.read())).toBe("abc");
  });

  it("drops a line to something that someone else deleted", () => {
    const start = canvasOf(shape("a"), shape("b"));
    const { me, them, meet } = setUp(start);
    const ends = { source: "a", target: "b", sourceHandle: "right", targetHandle: "left" };
    me.write(start, { ...start, edges: [newEdge(ends)] });
    them.write(start, canvasOf(shape("a")));
    meet();
    expect(me.read().edges).toEqual([]);
  });
});

describe("the most that can stay in place", () => {
  it.each([
    [[], []],
    [
      [3, 1, 2],
      [1, 2],
    ],
    [
      [1, 5, 2, 3, 9, 4],
      [1, 2, 3, 4],
    ],
    [[2, 2, 1], [1]],
  ])("of %j is %j", (places, staying) => {
    expect(longestRise(places.map((at) => ({ at }))).map(({ at }) => at)).toEqual(staying);
  });
});

describe("the drawing on the screen", () => {
  it("takes over what others did and keeps what isn't written yet", () => {
    const known = canvasOf(shape("a"), shape("b"), shape("gone"));
    const drawing = toDrawing(canvasOf(shape("a", 10), shape("b"), shape("gone"), shape("new")));
    const [first] = drawing.nodes;
    const next = redrawn(drawing, canvasOf(shape("a"), shape("b", 40)), known);
    expect(next.nodes[0]).toBe(first);
    expect(toCanvas(next)).toEqual(canvasOf(shape("a", 10), shape("b", 40), shape("new")));
  });

  it("doesn't pull away what you are holding", () => {
    const drawing = toDrawing(canvasOf(shape("a")));
    const held = { ...drawing, nodes: drawing.nodes.map((node) => ({ ...node, dragging: true })) };
    const next = redrawn(held, canvasOf(shape("a", 90)), canvasOf(shape("a")));
    expect(next.nodes[0]?.position.x).toBe(0);
  });
});
