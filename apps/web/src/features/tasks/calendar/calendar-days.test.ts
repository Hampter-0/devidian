import { describe, expect, it } from "vitest";
import { dayLabel } from "./calendar-days.js";

describe("the label of a day", () => {
  it("has the month where one starts, short where there is little room", () => {
    expect(dayLabel("2026-12-31", "long")).toBe("31");
    expect(dayLabel("2027-01-01", "long")).toBe("1 January");
    expect(dayLabel("2027-01-01", "short")).toBe("1 Jan");
  });
});
