import { describe, expect, it } from "vitest";
import { notePropertiesSchema, tagsOf, withType } from "./note-properties.js";
import { isUnderTag, renameTagIn, tagPlaces, tagSchema } from "./note-tags.js";

const tags = (text: string) => tagPlaces(text).map(({ tag }) => tag);

describe("tags in a text", () => {
  it("are words after a #", () => {
    expect(tags("#hay and #food/seeds, #to-do\n#café!")).toEqual([
      "hay",
      "food/seeds",
      "to-do",
      "café",
    ]);
    expect(tags("#my\\_tag")).toEqual(["my_tag"]);
  });

  it("aren't headings, numbers, addresses, links or code", () => {
    const text = "# Heading\n## More\n#12 a#b https://example.com/#top [x](#y) [[Plan#Next]]";
    expect(tags(text)).toEqual([]);
    expect(tags("`#code` ```\n#more\n``` #real")).toEqual(["real"]);
  });

  it("say where they are", () => {
    expect(tagPlaces("a #hay")).toEqual([{ tag: "hay", from: 2, to: 6 }]);
  });

  it("get a new name, with the ones under them", () => {
    const text = "#food #Food/seeds #foodie `#food` # food";
    expect(renameTagIn(text, "food", "eat")).toBe("#eat #eat/seeds #foodie `#food` # food");
    expect(isUnderTag("foodie", "food")).toBe(false);
  });

  it("are checked", () => {
    expect(tagSchema.parse(" #hay ")).toBe("hay");
    for (const wrong of ["", "two words", "12", "a//b", "/a", "a#b"]) {
      expect(tagSchema.safeParse(wrong).success).toBe(false);
    }
  });
});

describe("properties", () => {
  it("add tags to those of the text, each once", () => {
    const properties = notePropertiesSchema.parse([
      { type: "tags", name: "tags", value: ["#Hay", "water"] },
    ]);
    expect(tagsOf("#hay #seeds", properties)).toEqual(["Hay", "water", "seeds"]);
  });

  it("have each name once, and keep tags to itself", () => {
    const text = (name: string) => ({ type: "text", name, value: "" });
    expect(notePropertiesSchema.safeParse([text("Size"), text("size")]).success).toBe(false);
    expect(notePropertiesSchema.safeParse([text("Tags")]).success).toBe(false);
  });

  it("keep what they can when their type changes", () => {
    const text = (value: string) => ({ type: "text" as const, name: "x", value });
    expect(withType(text("1,5"), "number").value).toBe(1.5);
    expect(withType(text("big"), "number").value).toBeNull();
    expect(withType(text("a, b,"), "list").value).toEqual(["a", "b"]);
    expect(withType(text("2026-12-24"), "datetime").value).toBe("2026-12-24T09:00");
    expect(withType(text("2026-99-99"), "date").value).toBeNull();
    expect(withType({ type: "checkbox", name: "x", value: true }, "text").value).toBe("true");
  });
});
