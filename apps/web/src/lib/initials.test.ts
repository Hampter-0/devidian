import { describe, expect, it } from "vitest";
import { initials } from "./initials.js";

describe("initials", () => {
  it("uses the first and last word", () => {
    expect(initials("John Michael Doe")).toBe("JD");
  });

  it("uses the first two letters of a single word", () => {
    expect(initials("hampter")).toBe("HA");
  });

  it("ignores extra whitespace", () => {
    expect(initials("  Jane   Doe ")).toBe("JD");
  });

  it("falls back to a question mark for empty names", () => {
    expect(initials("   ")).toBe("?");
  });
});
