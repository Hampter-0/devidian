import { describe, expect, it } from "vitest";
import { parseRange } from "./byte-range.js";

describe("parseRange", () => {
  it.each([
    [undefined, undefined],
    ["bytes=-", undefined],
    ["bytes=0-1,4-5", undefined],
    ["bytes=2-", { start: 2, end: 9 }],
    ["bytes=2-4", { start: 2, end: 4 }],
    ["bytes=2-400", { start: 2, end: 9 }],
    ["bytes=-3", { start: 7, end: 9 }],
    ["bytes=-30", { start: 0, end: 9 }],
    ["bytes=10-", null],
    ["bytes=5-2", null],
    ["bytes=-0", null],
  ])("reads %s", (header, expected) => {
    expect(parseRange(header, 10)).toEqual(expected);
  });
});
