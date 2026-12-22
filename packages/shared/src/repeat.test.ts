import { describe, expect, it } from "vitest";
import { nextRepeat, repeatsUntil, type Repeat } from "./repeat.js";

const TUESDAY = "2026-12-22";

describe("repeating", () => {
  it.each<[Repeat, string, string]>([
    [{ kind: "daily" }, "2026-12-31", "2027-01-01"],
    [{ kind: "weekly", days: [1] }, TUESDAY, "2026-12-29"],
    [{ kind: "weekly", days: [1, 4] }, TUESDAY, "2026-12-25"],
    [{ kind: "weekly", days: [0, 1] }, TUESDAY, "2026-12-28"],
    [{ kind: "monthly", week: 4, weekday: 1 }, TUESDAY, "2027-01-26"],
    [{ kind: "monthly", week: "last", weekday: 1 }, TUESDAY, "2026-12-29"],
    [{ kind: "monthly", day: 22 }, TUESDAY, "2027-01-22"],
    [{ kind: "monthly", day: 28 }, TUESDAY, "2026-12-28"],
    [{ kind: "monthly", day: "last" }, "2027-01-31", "2027-02-28"],
    [{ kind: "yearly" }, "2028-02-29", "2029-02-28"],
    [{ kind: "custom", unit: "week", every: 2, days: [1, 3] }, TUESDAY, "2026-12-24"],
    [{ kind: "custom", unit: "week", every: 2, days: [1] }, TUESDAY, "2027-01-05"],
    [{ kind: "custom", unit: "month", every: 14, day: 22 }, TUESDAY, "2028-02-22"],
  ])("%o after %s is %s", (repeat, dueDate, next) => {
    expect(nextRepeat(repeat, dueDate, "2026-12-30")).toBe(next);
  });

  it("counts periodically from the day it was completed", () => {
    expect(nextRepeat({ kind: "periodically", after: 7 }, "2026-12-01", TUESDAY)).toBe(
      "2026-12-29",
    );
  });

  it("knows the days ahead, except when they depend on completing it", () => {
    const weekly: Repeat = { kind: "weekly", days: [1] };
    expect(repeatsUntil(weekly, TUESDAY, "2027-01-05")).toEqual(["2026-12-29", "2027-01-05"]);
    expect(repeatsUntil({ kind: "periodically", after: 1 }, TUESDAY, "2027-01-05")).toEqual([]);
  });
});
