import { describe, expect, it } from "vitest";
import { readConnections } from "./connections.js";
import { readEntities } from "./entities.js";
import { readGraph } from "./graph.js";
import { readSequence } from "./sequence.js";
import { withSetting } from "./settings.js";

describe("lines between things", () => {
  it("reads every kind, chains, branches and what is written on them", () => {
    const names = (text: string) =>
      readConnections(text)?.map(({ from, to }) => `${from.name}${to.name}`);
    const ends = (text: string) =>
      readConnections(text)?.map(({ from, to, connector }) => [from.name, to.name, connector]);
    expect(ends("A > B")).toEqual([["A", "B", { start: false, end: true, dashed: false }]]);
    expect(ends("A <--> B")).toEqual([["A", "B", { start: true, end: true, dashed: true }]]);
    expect(ends("web-01 - web-02")).toEqual([
      ["web-01", "web-02", { start: false, end: false, dashed: false }],
    ]);
    expect(names("A > B, C > D")).toEqual(["AB", "AC", "BD", "CD"]);
    expect(ends("web-01, web-02")).toBeUndefined();
    expect(readConnections('User > "http://localhost:80": GET: all [color: red]')).toMatchObject([
      { to: { name: "http://localhost:80" }, label: "GET: all", props: { color: "red" } },
    ]);
  });
});

describe("a flow chart", () => {
  it("reads things, groups in groups and lines", () => {
    const graph = readGraph(
      `title Feeding // every day
Hungry? [shape: diamond, color: yellow, icon: utensils]
Outer {
  Inner [label: "Food, fresh"] {
    Hay, Seeds
  }
  Water
}
Hungry? > Hay: yes
Hungry? > Sleep [shape: oval]`,
      "flow",
    );
    expect(graph.problems).toEqual([]);
    expect(graph.settings).toMatchObject({ title: "Feeding", direction: "down" });
    expect(graph.parts.map(({ key, parent }) => [key, parent])).toEqual([
      ["Hungry?", undefined],
      ["Outer", undefined],
      ["Inner", "Outer"],
      ["Hay", "Inner"],
      ["Seeds", "Inner"],
      ["Water", "Outer"],
      ["Sleep", undefined],
    ]);
    expect(graph.parts[0]?.look).toMatchObject({ shape: "diamond", color: "yellow" });
    expect(graph.parts[2]?.look.label).toBe("Food, fresh");
    expect(graph.parts[6]?.look.shape).toBe("pill");
    expect(graph.lines.map(({ label }) => label)).toEqual(["yes", ""]);
  });

  it("uses a setting from where it stands", () => {
    const { lines, settings } = readGraph(
      "A > B\nconnectorStyle arc\nB > C\nC > D: [connectorStyle: straight]\ncolormode bold",
      "flow",
    );
    expect(lines.map(({ style }) => style)).toEqual(["elbow", "arc", "straight"]);
    expect(settings.colorMode).toBe("bold");
  });

  it("says on which line something is wrong and draws the rest", () => {
    const { problems, parts } = readGraph("direction sideways\nA\nA\n> B\nCage {\n  Hay", "flow");
    expect(problems.map(({ line }) => line).sort()).toEqual([1, 3, 4, 5]);
    expect(parts.map(({ key }) => key)).toEqual(["A", "Cage", "Hay"]);
  });

  it("reads a legend, and only links of the web", () => {
    const { legend, parts } = readGraph(
      `legend [position: bottom] {
  [connection: -->, color: orange, label: Later]
  [shape: diamond, label: Choice]
}
Docs [link: "https://example.com/hay"]
Bad [link: "javascript:alert(1)"]`,
      "flow",
    );
    expect(legend).toMatchObject({
      position: "bottom",
      items: [
        { label: "Later", color: "orange", connector: { end: true, dashed: true } },
        { shape: "diamond" },
      ],
    });
    expect(parts.map(({ look }) => look.link)).toEqual(["https://example.com/hay", undefined]);
  });
});

describe("tables", () => {
  it("reads rows and what they belong to", () => {
    const { entities, relations, problems } = readEntities(
      `hampters.cage_id > cages.id
hampters [icon: rat, color: blue] {
  id uuid pk
  kind "enum(dwarf, golden)" not null
  weight decimal(10,2)
}
cages { }`,
    );
    expect(problems).toEqual([]);
    expect(entities[0]?.attributes).toEqual([
      { name: "id", type: "uuid", more: "pk" },
      { name: "kind", type: "enum(dwarf, golden)", more: "not null" },
      { name: "weight", type: "decimal(10,2)", more: "" },
      { name: "cage_id", type: "", more: "" },
    ]);
    expect(relations).toMatchObject([
      { from: { entity: "hampters", attribute: "cage_id" }, to: { entity: "cages" } },
    ]);
  });
});

describe("messages in order", () => {
  it("reads blocks, activations and the order of the columns", () => {
    const { columns, steps, problems } = readSequence(
      `order Feeder, Jane
Jane [icon: user] > Feeder: More seeds
activate Feeder
alt [label: if there are any] {
  Feeder > Jane: Seeds
}
else [label: if not] {
  Feeder --> Jane: Sorry
}
deactivate Feeder`,
    );
    expect(problems).toEqual([]);
    expect(columns.map(({ key }) => key)).toEqual(["Feeder", "Jane"]);
    expect(steps.map(({ kind }) => kind)).toEqual([
      "message",
      "activate",
      "block",
      "block",
      "deactivate",
    ]);
    expect(steps[3]).toMatchObject({ type: "else", follows: true, label: "if not" });
    expect(readSequence("else {\n A > B\n}\nwhile {\n}").problems).toHaveLength(2);
  });
});

describe("changing a setting", () => {
  it("writes it in the code, under the title", () => {
    const code = "title Food\nA > B";
    const next = withSetting(code, "direction", "right");
    expect(next).toBe("title Food\ndirection right\nA > B");
    expect(withSetting(next, "direction", "up")).toBe("title Food\ndirection up\nA > B");
    expect(withSetting(code, "title", undefined)).toBe("A > B");
  });
});
