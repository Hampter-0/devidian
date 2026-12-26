import type { CanvasDiagram } from "@devidian/shared";
import { describe, expect, it } from "vitest";
import { readGraph } from "../graph.js";
import { codeOf, withCopied, withGroupAround } from "./copy-parts.js";
import { withLineBetween, withLineChanged, withoutLinesOf } from "./edit-lines.js";
import { withGroupMoved, withName, withoutParts, withPart, withProps } from "./edit-parts.js";

const CODE = `title Cage // of hampter
direction right

Start [shape: oval, icon: play]
House {
  Wheel [color: blue], Bowl
  Tunnel {
    Nest
  }
}

Start > Wheel: run
Wheel > Bowl > Nest`;

const flow = (code: string) => ({ code, diagram: "flow" as const });
const drawn = (code: string, diagram: CanvasDiagram = "flow") => {
  const { parts, lines, problems } = readGraph(code, diagram);
  return {
    parts: parts.map(({ key, parent }) => [parent, key].filter(Boolean).join("/")),
    lines: lines.map(({ from, to, label }) => `${from}>${to}${label && `:${label}`}`),
    problems,
  };
};
const idOf = (code: string, from: string, to: string) =>
  readGraph(code, "flow").lines.find((line) => line.from === from && line.to === to)?.id ?? "";

describe("adding to a diagram", () => {
  it("writes something new last in its group, or before the lines", () => {
    const first = withPart(flow(CODE), { name: "Process", props: { shape: "rectangle" } });
    expect(first.code).toContain("  }\n}\nProcess [shape: rectangle]\n\nStart > Wheel: run");
    const second = withPart(flow(first.code), { name: "Process" }, "House");
    expect(second.name).toBe("Process_1");
    expect(second.code).toContain("    Nest\n  }\n  Process_1\n}\nProcess");
    const third = withPart(flow(second.code), { name: "Group", group: true }, "Tunnel");
    expect(third.code).toContain("    Nest\n    Group {\n    }\n  }\n  Process_1");
    expect(drawn(third.code).problems).toEqual([]);
  });

  it("starts an empty diagram, and one with only lines", () => {
    expect(withPart(flow(""), { name: "Hay" }).code).toBe("Hay");
    expect(withPart(flow("title Cage"), { name: "Hay" }).code).toBe("title Cage\nHay");
    expect(withPart(flow("title Cage\nA > B"), { name: "Hay" }).code).toBe(
      "title Cage\nHay\n\nA > B",
    );
    expect(withPart(flow("House { Bed }"), { name: "Hay" }, "House").code).toBe(
      "House { Bed\n  Hay\n}",
    );
  });

  it("puts names that mean something else between quotes", () => {
    const { code } = withPart(flow("A"), { name: "Direction > up, or down" });
    expect(code).toBe('A\n"Direction > up, or down"');
    expect(drawn(code).parts).toEqual(["A", "Direction > up, or down"]);
  });

  it("draws a line between two things", () => {
    expect(withLineBetween(CODE, "Nest", "Start")).toBe(`${CODE}\nNest > Start`);
    expect(withLineBetween("A\nB", "A", "B")).toBe("A\nB\n\nA > B");
  });
});

describe("changing what is in a diagram", () => {
  it("changes only the properties that are asked for", () => {
    expect(withProps(flow(CODE), ["Start"], { icon: undefined, color: "red" })).toContain(
      "Start [shape: oval, color: red]\n",
    );
    expect(withProps(flow(CODE), ["Start"], { icon: undefined, shape: undefined })).toContain(
      "\nStart\nHouse",
    );
    expect(withProps(flow(CODE), ["Tunnel"], { label: "Dark, long" })).toContain(
      'Tunnel [label: "Dark, long"] {',
    );
    const both = withProps(flow(CODE), ["Wheel", "Bowl"], { textSize: "large" });
    expect(both).toContain("Wheel [color: blue, textSize: large], Bowl [textSize: large]");
    expect(withProps(flow("A > B"), ["B"], { color: "red" })).toBe("B [color: red]\n\nA > B");
  });

  it("writes another name everywhere, and a label when the name is taken", () => {
    const { name, code } = withName(flow(CODE), "Wheel", "Big wheel");
    expect(name).toBe("Big wheel");
    expect(code).toContain("Big wheel [color: blue], Bowl");
    expect(drawn(code).lines).toEqual(["Start>Big wheel:run", "Big wheel>Bowl", "Bowl>Nest"]);
    const taken = withName(flow(CODE), "Wheel", "Bowl");
    expect(taken.name).toBe("Wheel");
    expect(taken.code).toContain("Wheel [color: blue, label: Bowl]");
  });

  it("changes one line out of a chain", () => {
    const id = idOf(CODE, "Bowl", "Nest");
    const code = withLineChanged(flow(CODE), [id], {
      label: "sleep [well]",
      connector: { start: true, dashed: true },
      props: { color: "red" },
    });
    expect(code).toContain('Wheel > Bowl\nBowl <--> Nest: "sleep [well]" [color: red]');
    const plain = withLineChanged(flow("A > B: x"), ["0:A>B"], {
      label: "",
      connector: { end: false },
    });
    expect(plain).toBe("A - B");
  });

  it("swaps pools", () => {
    const code = "One {\n  A\n}\nTwo {\n  B\n}\n\nA > B";
    const swapped = withGroupMoved({ code, diagram: "process" }, "One", 1);
    expect(swapped).toBe("Two {\n  B\n}\nOne {\n  A\n}\n\nA > B");
    expect(withGroupMoved({ code, diagram: "process" }, "One", -1)).toBe(code);
  });
});

describe("taking things out of a diagram", () => {
  it("takes the lines along, and keeps the others", () => {
    const code = withoutParts(flow(CODE), ["Wheel"]);
    expect(drawn(code)).toEqual({
      parts: ["Start", "House", "House/Bowl", "House/Tunnel", "Tunnel/Nest"],
      lines: ["Bowl>Nest"],
      problems: [],
    });
    expect(drawn(withoutParts(flow("A > B > C"), ["B"])).parts).toEqual(["A", "C"]);
    expect(drawn(withoutParts(flow(CODE), ["House"]))).toMatchObject({
      parts: ["Start"],
      lines: [],
    });
    expect(drawn(withoutParts(flow("A, B, C"), ["B", "C"])).parts).toEqual(["A"]);
  });

  it("takes out one line", () => {
    const id = idOf(CODE, "Wheel", "Bowl");
    expect(drawn(withoutLinesOf(flow(CODE), [id])).lines).toEqual(["Start>Wheel:run", "Bowl>Nest"]);
  });
});

describe("copying and grouping", () => {
  it("adds a copy with names of its own and the lines between", () => {
    const piece = codeOf(flow(CODE), ["Wheel", "Tunnel", "Bowl"]);
    expect(drawn(piece)).toEqual({
      parts: ["Wheel", "Bowl", "Tunnel", "Tunnel/Nest"],
      lines: ["Wheel>Bowl", "Bowl>Nest"],
      problems: [],
    });
    const copied = withCopied(flow(CODE), piece, "House");
    expect(copied?.keys).toEqual(["Wheel_1", "Bowl_1", "Tunnel_1"]);
    const after = drawn(copied?.code ?? "");
    expect(after.problems).toEqual([]);
    expect(after.parts).toContain("House/Wheel_1");
    expect(after.parts).toContain("Tunnel_1/Nest_1");
    expect(after.lines.slice(-2)).toEqual(["Wheel_1>Bowl_1", "Bowl_1>Nest_1"]);
    expect(withCopied(flow(CODE), "Just } some words")).toBeUndefined();
  });

  it("puts a group around things where they are", () => {
    const { name, code } = withGroupAround(flow(CODE), ["Wheel", "Tunnel"]);
    expect(name).toBe("Group");
    expect(drawn(code)).toEqual({
      parts: [
        "Start",
        "House",
        "House/Bowl",
        "House/Group",
        "Group/Wheel",
        "Group/Tunnel",
        "Tunnel/Nest",
      ],
      lines: ["Start>Wheel:run", "Wheel>Bowl", "Bowl>Nest"],
      problems: [],
    });
    expect(drawn(withGroupAround(flow("A > B"), ["A"]).code).parts).toEqual([
      "Group",
      "Group/A",
      "B",
    ]);
  });
});
