import type { CanvasNode } from "@devidian/shared";
import { describe, expect, it } from "vitest";
import { bundled, unbundled, wholeBundles } from "./canvas-bundles.js";
import { looksOf } from "./canvas-colors.js";
import { fitted, reordered } from "./canvas-groups.js";
import { withLine, withLooseEnd } from "./canvas-lines.js";
import { chosenPart, toCanvas, toDrawing, withPart, type Drawing } from "./canvas-model.js";
import { chosenBox, stretched, withCopyLeft } from "./canvas-moves.js";
import { pixelsOf, sizeName, stepped } from "./canvas-text.js";
import { sketchOf, sketchPath } from "./sketch-path.js";
import { comboOf } from "./use-canvas-keys.js";

const box = (id: string, x: number, parentId: string | null = null): CanvasNode => ({
  id,
  x,
  y: 0,
  parentId,
  kind: "shape",
  shape: "rounded",
  icon: null,
  text: id,
  textSize: 14,
  color: "blue",
  width: 100,
  height: 50,
});
const drawing = toDrawing({ nodes: [box("a", 0), box("b", 200), box("c", 400)], edges: [] });
const order = ({ nodes }: Drawing) => nodes.map(({ id }) => id).join("");

function select({ nodes, edges }: Drawing, ...ids: string[]): Drawing {
  return { nodes: nodes.map((node) => ({ ...node, selected: ids.includes(node.id) })), edges };
}

describe("groups without a frame", () => {
  it("are selected as a whole, and come apart one at a time", () => {
    const inner = bundled(select(drawing, "a", "b"));
    const outer = bundled(select(inner, "a", "b", "c"));
    const one = wholeBundles(select(outer, "a").nodes);
    expect(one.every(({ selected }) => selected)).toBe(true);
    const apart = unbundled(select(outer, "a", "b", "c"));
    const left = wholeBundles(select(apart, "a").nodes).filter(({ selected }) => selected);
    expect(left.map(({ id }) => id)).toEqual(["a", "b"]);
  });

  it("stay together when copied, apart from the first", () => {
    const made = bundled(select(drawing, "a", "b"));
    const { nodes } = toCanvas(withPart(made, chosenPart(made), { x: 0, y: 0 }));
    const [a, , , copyA, copyB] = nodes;
    expect(copyA?.bundles).toEqual(copyB?.bundles);
    expect(copyA?.bundles).not.toEqual(a?.bundles);
  });
});

describe("the order", () => {
  it("goes one step or all the way", () => {
    expect(order(reordered(select(drawing, "a"), "forward"))).toBe("bac");
    expect(order(reordered(select(drawing, "c"), "backward"))).toBe("acb");
    expect(order(reordered(select(drawing, "b", "c"), "forward"))).toBe("abc");
    expect(order(reordered(select(drawing, "a"), "front"))).toBe("bca");
  });
});

describe("lines", () => {
  it("can end in an empty place, and lose that end again", () => {
    const made = withLine(drawing, { node: "a", side: "right" }, { x: 50, y: 300 }, "arrow");
    const [edge] = made.edges;
    expect(toCanvas(made).nodes.at(-1)).toMatchObject({ kind: "point", x: 50, y: 300 });
    expect(toCanvas(made).edges).toMatchObject([{ source: "a", targetSide: "any" }]);
    if (!edge) {
      throw new Error("There is no line");
    }
    const moved = withLooseEnd(made, edge, "target", { x: 9, y: 9 });
    expect(toCanvas(moved).nodes.filter(({ kind }) => kind === "point")).toMatchObject([{ x: 9 }]);
  });
});

describe("more than one at a time", () => {
  it("grow together from a corner", () => {
    const chosen = select(drawing, "a", "b");
    const from = chosenBox(chosen);
    expect(from).toEqual({ x: 0, y: 0, width: 300, height: 50 });
    if (!from) {
      throw new Error("Nothing is selected");
    }
    const next = toCanvas(stretched(chosen, from, { ...from, width: 600, height: 100 }, false));
    expect(next.nodes).toMatchObject([
      { x: 0, width: 200, height: 100 },
      { x: 400, width: 200 },
      { x: 400, width: 100 },
    ]);
  });

  it("leave a copy behind under them", () => {
    const after = withCopyLeft(select(drawing, "b"));
    expect(after.nodes).toHaveLength(4);
    expect(after.nodes[0]).toMatchObject({ position: { x: 200, y: 0 }, selected: false });
    expect(after.nodes.filter(({ selected }) => selected).map(({ id }) => id)).toEqual(["b"]);
  });

  it("fit in the figure around them", () => {
    const figure: CanvasNode = {
      id: "f",
      kind: "group",
      x: 0,
      y: 0,
      parentId: null,
      text: "Figure 1",
      color: "gray",
      width: 900,
      height: 900,
    };
    const full = toDrawing({ nodes: [figure, box("a", 100, "f")], edges: [] });
    const { nodes } = toCanvas(fitted(select(full, "f")));
    expect(nodes).toMatchObject([
      { x: 70, y: -30, width: 160, height: 110 },
      { x: 30, y: 30 },
    ]);
  });
});

describe("the look of things", () => {
  it("fills a shape softly, fully or not at all", () => {
    const item = { ...box("a", 0), fill: "bold", color: "yellow" } as Parameters<typeof looksOf>[0];
    expect(looksOf(item)).toEqual({ fill: "#eab308", line: "#eab308", words: "#1b1b1b" });
    expect(looksOf({ ...item, empty: true, stroke: "#112233" })).toMatchObject({
      fill: "transparent",
      line: "#112233",
    });
  });

  it("knows the sizes from before", () => {
    expect(pixelsOf("large")).toBe(20);
    expect(sizeName(undefined)).toBe("Medium");
    expect(sizeName(17)).toBe("17px");
    expect([stepped(14, 1), stepped(14, -1), stepped(8, -1)]).toEqual([16, 12, 8]);
  });

  it("keeps a sketch from its own corner", () => {
    const sketch = sketchOf([
      { x: 20, y: 40 },
      { x: 60, y: 10 },
    ]);
    expect(sketch.at).toEqual({ x: 20, y: 10 });
    expect(sketch.points).toEqual([0, 30, 40, 0]);
    expect(sketchPath(sketch.points, 2)).toBe("M0.0 30.0L80.0 0.0");
  });
});

describe("a shortcut", () => {
  it("is the same whatever Shift makes of the key", () => {
    const none = { ctrlKey: false, metaKey: false, shiftKey: false, altKey: false };
    expect(comboOf({ ...none, key: "!", code: "Digit1", shiftKey: true })).toBe("shift+1");
    expect(comboOf({ ...none, key: "}", code: "", metaKey: true, shiftKey: true })).toBe(
      "ctrl+shift+]",
    );
    expect(comboOf({ ...none, key: "ç", code: "KeyC", altKey: true })).toBe("alt+c");
  });
});
