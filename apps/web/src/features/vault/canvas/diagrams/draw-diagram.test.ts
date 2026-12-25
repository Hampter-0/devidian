import { CANVAS_DIAGRAMS } from "@devidian/shared";
import { describe, expect, it } from "vitest";
import { placedScene } from "./diagram-area.js";
import { readDiagram } from "./draw-diagram.js";
import { EXAMPLES } from "./examples.js";
import { withMoves } from "./moves.js";
import type { Area, Scene } from "./scene.js";
import { STARTERS } from "./starters.js";

const all = [
  ...CANVAS_DIAGRAMS.map((diagram) => ({ name: diagram, diagram, code: STARTERS[diagram] })),
  ...EXAMPLES,
];
const meets = (a: Area, b: Area) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const at = (scene: Scene, key: string) => {
  const found = [...scene.blocks, ...scene.frames].find((part) => part.key === key);
  if (!found) {
    throw new Error(`${key} is not there`);
  }
  return found;
};

describe("where everything in a diagram goes", () => {
  it.each(all)("gives everything in $name a place of its own", async ({ diagram, code }) => {
    const read = readDiagram(diagram, code);
    expect(read.problems).toEqual([]);
    const { blocks, lines } = await read.layout();
    expect(blocks.length).toBeGreaterThan(1);
    expect(lines.length).toBeGreaterThan(1);
    const touching = blocks.filter((block, index) =>
      blocks.slice(index + 1).some((other) => meets(block, other)),
    );
    expect(touching).toEqual([]);
  });

  it("follows the direction and keeps a group around what is in it", async () => {
    const code = "direction right\nCage > Group\nGroup { Wheel, Bowl }";
    const scene = await readDiagram("flow", code).layout();
    const [cage, group, wheel] = ["Cage", "Group", "Wheel"].map((key) => at(scene, key));
    expect(cage && group && cage.x + cage.width < group.x).toBe(true);
    expect(group && wheel && meets(group, wheel) && group.x < wheel.x).toBe(true);
  });

  it("puts steps in lanes and makes a line to another pool a message", async () => {
    const code = "Shop { Desk { Order > Pack } }\nHome { Wait }\nPack > Wait";
    const scene = await readDiagram("process", code).layout();
    expect(meets(at(scene, "Desk"), at(scene, "Pack"))).toBe(true);
    expect(scene.lines.map(({ dashed }) => dashed)).toEqual([false, true]);
  });

  it("draws the messages of a sequence below each other, with numbers", async () => {
    const code = "autoNumber on\nA > B: one\nactivate B\nB --> A: two\ndeactivate B";
    const scene = await readDiagram("sequence", code).layout();
    const messages = scene.lines.filter(({ label }) => label);
    expect(messages.map(({ label }) => label)).toEqual(["1. one", "2. two"]);
    const [first = 0, second = 0] = messages.map(({ points }) => points?.[0]?.y);
    expect(second).toBeGreaterThan(first);
    expect(scene.bars).toHaveLength(1);
  });
});

describe("dragging parts of a diagram", () => {
  it("takes the lines along and goes around what is in the way", async () => {
    const scene = await readDiagram("flow", "A > B > C").layout();
    const drawn = withMoves(scene, { C: { x: 400, y: 0 } });
    expect(drawn.blocks.find(({ key }) => key === "C")?.x).toBe(at(scene, "C").x + 400);
    const line = drawn.lines.find(({ to }) => to?.key === "C");
    expect(line?.finishAt.x).toBeGreaterThan(at(scene, "C").x + 300);
    expect(drawn.lines).toHaveLength(2);
  });

  it("stretches a group around a part that left, and grows to the left", async () => {
    const scene = await readDiagram("flow", "Group { A > B }").layout();
    const before = placedScene(scene, {}).area;
    const { drawn, area } = placedScene(scene, { A: { x: -300, y: 0 } });
    expect(area.x).toBeLessThan(before.x);
    expect(drawn.frames[0]?.width).toBeGreaterThan(at(scene, "Group").width);
  });

  it("keeps the lanes where they are", async () => {
    const code = "Shop { Desk { Order > Pack }\n Back { Send } }";
    const scene = await readDiagram("process", code).layout();
    const { frames } = withMoves(scene, { Pack: { x: 500, y: 20 } });
    const [shop, desk, back] = ["Shop", "Desk", "Back"].map((key) =>
      frames.find((frame) => frame.key === key),
    );
    expect(desk).toMatchObject({ y: at(scene, "Desk").y, height: at(scene, "Desk").height });
    expect(desk?.width).toBeGreaterThan(at(scene, "Desk").width);
    expect(back?.width).toBe(desk?.width);
    expect((shop?.x ?? 0) + (shop?.width ?? 0)).toBe((desk?.x ?? 0) + (desk?.width ?? 0));
  });
});
