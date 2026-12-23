import { describe, expect, it } from "vitest";
import { excerptAround } from "./excerpt.js";

describe("an excerpt", () => {
  it("leaves out the marks of markdown and tables", () => {
    const text =
      "## Day\n\n| Day | What |\n| --- | :-: |\n| Monday | [[Food\\|hay]] |\n\n- **Seeds**";
    expect(excerptAround(text, "")).toBe("Day Day What Monday [[Food|hay]] Seeds");
  });

  it("starts near the words that were found", () => {
    const excerpt = excerptAround(`${"hay ".repeat(60)}seeds ${"hay ".repeat(60)}`, "SEEDS");
    expect(excerpt).toMatch(/^….*seeds.*…$/);
    expect(excerpt.length).toBeLessThan(170);
  });
});
