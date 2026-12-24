import { describe, expect, it } from "vitest";
import { linksTo, noteLinks, noteTarget, renameLinks } from "./note-links.js";

const targets = (text: string) => noteLinks(text).map(({ target }) => target);

describe("note links", () => {
  it("reads the title, without other words or a heading", () => {
    expect(targets("[[Food]], [[Food|snacks]] and [[Food#Hay]]")).toEqual(["Food", "Food", "Food"]);
    expect(targets("[[]] [[ ]] [Food] [[#Hay]]")).toEqual([]);
  });

  it("sees through the backslashes of the writer, but not in code", () => {
    expect(targets("\\[\\[snake\\_case\\]\\]")).toEqual(["snake_case"]);
    expect(targets("| [[Food\\|snacks]] |")).toEqual(["Food"]);
    expect(targets("`[[Food]]`\n\n```\n[[Food]]\n```\n\n[[Hay]]")).toEqual(["Hay"]);
  });

  it("takes a link apart", () => {
    const parts = (inside: string) => {
      const { title, heading, words } = noteTarget(inside);
      return [title, heading, words];
    };
    expect(parts("Food")).toEqual(["Food", "", ""]);
    expect(parts("Food#Hay and seeds")).toEqual(["Food", "Hay and seeds", ""]);
    expect(parts("Food|snacks")).toEqual(["Food", "", "snacks"]);
    expect(parts("snake\\_case#Hay\\|snacks")).toEqual(["snake_case", "Hay", "snacks"]);
  });

  it("counts and renames embeds too", () => {
    expect(targets("![[Food#Hay]]")).toEqual(["Food"]);
    expect(renameLinks("![[Food#Hay]]", "Food", "Snacks")).toBe("![[Snacks#Hay]]");
  });

  it("renames the links to one note only", () => {
    const text = "[[food]] [[Food|snacks]] [[Food fair]] `[[Food]]`";
    expect(renameLinks(text, "Food", "Hay $&")).toBe(
      "[[Hay $&]] [[Hay $&|snacks]] [[Food fair]] `[[Food]]`",
    );
    expect(linksTo(text, "FOOD FAIR")).toBe(true);
    expect(linksTo(text, "Fair")).toBe(false);
  });
});
