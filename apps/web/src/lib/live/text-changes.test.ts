import { expect, it } from "vitest";
import { changeBetween, movedCursor } from "./text-changes.js";

it("finds what changed in a text", () => {
  expect(changeBetween("hay", "hay")).toEqual({ at: 3, removed: 0, added: "" });
  expect(changeBetween("hay", "more hay")).toEqual({ at: 0, removed: 0, added: "more " });
  expect(changeBetween("aaa", "aa")).toEqual({ at: 2, removed: 1, added: "" });
  expect(changeBetween("buy hay now", "buy seeds now")).toEqual({
    at: 4,
    removed: 3,
    added: "seeds",
  });
});

it("keeps a cursor at the same words", () => {
  const change = changeBetween("buy hay now", "buy seeds now");
  expect(movedCursor(2, change)).toBe(2);
  expect(movedCursor(5, change)).toBe(9);
  expect(movedCursor(8, change)).toBe(10);
});
