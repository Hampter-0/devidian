import { describe, expect, it } from "vitest";
import { lastActive } from "./last-active.js";

const now = new Date(2026, 11, 15, 12, 0);

describe("lastActive", () => {
  it.each([
    [new Date(2026, 11, 15, 9, 0), "Active today"],
    [new Date(2026, 11, 14, 23, 0), "Active yesterday"],
    [new Date(2026, 11, 10, 8, 0), "Active 5 days ago"],
  ])("describes %s", (date, text) => {
    expect(lastActive(date.toISOString(), now)).toBe(text);
  });
});
