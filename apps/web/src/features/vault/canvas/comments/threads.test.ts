import { describe, expect, it } from "vitest";
import { toDrawing, type FlowNode } from "../canvas-model.js";
import { placeOfSpot, spotAt } from "./threads.js";

const box = { kind: "group", text: "", color: "default", width: 100, height: 100 } as const;
const { nodes } = toDrawing({
  nodes: [
    { ...box, id: "run", parentId: null, x: 100, y: 100, width: 300 },
    { ...box, id: "wheel", parentId: "run", x: 20, y: 20, width: 40, height: 40 },
  ],
  edges: [],
});

function moved(id: string, by: number): FlowNode[] {
  return nodes.map((node) => {
    if (node.id !== id) {
      return node;
    }
    return { ...node, position: { x: node.position.x + by, y: node.position.y } };
  });
}

describe("the place of a comment", () => {
  it("goes along with what it is on", () => {
    const spot = spotAt({ x: 130, y: 130 }, nodes);
    expect(spot.item).toEqual({ id: "wheel", x: 120, y: 120 });
    expect(placeOfSpot(spot, nodes)).toEqual({ x: 130, y: 130 });
    expect(placeOfSpot(spot, moved("wheel", 5))).toEqual({ x: 135, y: 130 });
    expect(placeOfSpot(spot, moved("run", 50))).toEqual({ x: 180, y: 130 });
  });

  it("stays when that is gone, or when it is on nothing", () => {
    expect(placeOfSpot(spotAt({ x: 130, y: 130 }, nodes), [])).toEqual({ x: 130, y: 130 });
    expect(spotAt({ x: 0, y: 0 }, nodes).item).toBeNull();
  });
});
