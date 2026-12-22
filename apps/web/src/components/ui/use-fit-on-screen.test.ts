import { describe, expect, it } from "vitest";
import { shiftToFit } from "./use-fit-on-screen.js";

describe("keeping a panel on the screen", () => {
  it("only moves a panel that doesn't fit where it is", () => {
    expect(shiftToFit(100, 300, 700)).toBe(0);
    expect(shiftToFit(400, 400, 700)).toBe(-108);
    expect(shiftToFit(-50, 400, 700)).toBe(58);
  });

  it("shows the start of a panel that is larger than the screen", () => {
    expect(shiftToFit(200, 900, 700)).toBe(-192);
  });
});
