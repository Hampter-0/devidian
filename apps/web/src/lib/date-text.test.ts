import { describe, expect, it } from "vitest";
import { parseDateText, parseTimeText, shortDate } from "./date-text.js";
import { spanFrom, workDays } from "./work-days.js";

const TODAY = "2026-12-22";

describe("typed dates and times", () => {
  it.each([
    ["18/12/26", "2026-12-18"],
    ["3-1-2027", "2027-01-03"],
    ["24 dec", "2026-12-24"],
    ["24/12", "2026-12-24"],
    ["tomorrow", "2026-12-23"],
    ["31/02/26", undefined],
    ["hampter", undefined],
  ])("reads %s as %s", (typed, day) => {
    expect(parseDateText(typed, TODAY)).toBe(day);
  });

  it.each([
    ["17:00", "17:00"],
    ["9", "09:00"],
    ["930", "09:30"],
    ["5pm", "17:00"],
    ["12 am", "00:00"],
    ["25:00", undefined],
    ["soon", undefined],
  ])("reads %s as %s", (typed, time) => {
    expect(parseTimeText(typed)).toBe(time);
  });

  it("writes a day the short way", () => {
    expect(shortDate("2026-12-08")).toBe("08/12/26");
  });
});

describe("working days", () => {
  it("counts them without the weekend", () => {
    expect(workDays("2026-12-18", "2026-12-22")).toBe(3);
    expect(workDays("2026-12-19", "2026-12-20")).toBe(0);
  });

  it("finds the other end of a span", () => {
    expect(spanFrom("2026-12-24", 5, -1)).toBe("2026-12-18");
    expect(spanFrom("2026-12-18", 3, 1)).toBe("2026-12-22");
    expect(spanFrom("2026-12-24", 1, -1)).toBe("2026-12-24");
  });
});
