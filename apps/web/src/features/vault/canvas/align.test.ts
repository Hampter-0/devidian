import { expect, it } from "vitest";
import { shiftsTo } from "./align.js";

const boxes = new Map([
  ["a", { x: 0, y: 0, width: 10, height: 10 }],
  ["b", { x: 15, y: 40, width: 20, height: 20 }],
  ["c", { x: 90, y: 10, width: 10, height: 10 }],
]);
const by = (to: Parameters<typeof shiftsTo>[1]) =>
  [...shiftsTo(boxes, to).values()].map(({ x, y }) => [x, y]);

it("lines things up on a side, in the middle or with the same room between them", () => {
  expect(by("left")).toEqual([
    [0, 0],
    [-15, 0],
    [-90, 0],
  ]);
  expect(by("right")).toEqual([
    [90, 0],
    [65, 0],
    [0, 0],
  ]);
  expect(by("middle")).toEqual([
    [0, 25],
    [0, -20],
    [0, 15],
  ]);
  expect(by("across")).toEqual([
    [0, 0],
    [25, 0],
    [0, 0],
  ]);
  expect(by("down")).toEqual([
    [0, 0],
    [0, 0],
    [0, 10],
  ]);
  expect(shiftsTo(new Map([...boxes].slice(0, 1)), "left").size).toBe(0);
});
