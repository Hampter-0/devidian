import { describe, expect, it } from "vitest";
import { splitTaskRefs } from "./task-refs.js";

describe("tasks named in a text", () => {
  it.each([
    ["See DEV-42.", ["See ", "DEV-42", "."]],
    ["DEV-1 and CAGE-20", ["", "DEV-1", " and ", "CAGE-20", ""]],
    ["XDEV-1, DEV-0, DEV-1a, DEV-1-2 and OPS-3", undefined],
  ])("finds those in %j", (text, parts) => {
    expect(splitTaskRefs(text, ["DEV", "CAGE"])).toEqual(parts ?? [text]);
  });

  it("finds nothing without projects", () => {
    expect(splitTaskRefs("DEV-1", [])).toEqual(["DEV-1"]);
  });
});
