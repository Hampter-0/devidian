import { describe, expect, it } from "vitest";
import { accentOnWhite, accentTones, contrast, DEFAULT_ACCENT } from "./accent.js";

const ACCENTS = ["#000000", "#ffffff", "#0b1f4d", "#ffe600", "#e11d48", "#16a34a", "#808080"];

describe("the shades of an accent colour", () => {
  it.each(ACCENTS)("can be read on dark, also for %s", (accent) => {
    const tones = accentTones(accent);

    expect(contrast(tones["--color-obsidian-500"], "#2a2a2a")).toBeGreaterThanOrEqual(3);
    expect(contrast(tones["--color-obsidian-300"], "#2a2a2a")).toBeGreaterThanOrEqual(6);
    expect(
      contrast(tones["--color-on-accent"], tones["--color-obsidian-500"]),
    ).toBeGreaterThanOrEqual(3);
  });

  it.each(ACCENTS)("can be read in an email, also for %s", (accent) => {
    expect(contrast(accentOnWhite(accent), "#ffffff")).toBeGreaterThanOrEqual(4);
  });

  it("stay as they are for a colour that is fine already", () => {
    expect(accentTones("#e11d48")["--color-obsidian-500"]).toBe("#e11d48");
    expect(accentTones(null)["--color-obsidian-500"]).toBe(DEFAULT_ACCENT);
    expect(accentOnWhite(null)).toBe(DEFAULT_ACCENT);
  });
});
