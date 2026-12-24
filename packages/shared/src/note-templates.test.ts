import { describe, expect, it } from "vitest";
import type { NoteProperty } from "./note-properties.js";
import { fillTemplate, formatMoment, joinProperties } from "./note-templates.js";

const words = { title: "Cage", day: "2026-01-05", time: "09:07" };
const text = (name: string, value: string): NoteProperty => ({ type: "text", name, value });
const tags = (...value: string[]): NoteProperty => ({ type: "tags", name: "tags", value });

describe("a template", () => {
  it("fills in the title, the date and the time", () => {
    const content = "# {{title}}\n{{date}} {{ Time }} {{date:dddd D MMMM YYYY}} {{other}}";
    expect(fillTemplate({ content, properties: [] }, words).content).toBe(
      "# Cage\n2026-01-05 09:07 Monday 5 January 2026 {{other}}",
    );
  });

  it("keeps signs in a title as they are", () => {
    const filled = fillTemplate(
      { content: "{{title}}", properties: [] },
      { ...words, title: "$& $1" },
    );
    expect(filled.content).toBe("$& $1");
  });

  it("fills in properties", () => {
    const list: NoteProperty = { type: "list", name: "Days", value: ["{{date}}"] };
    const properties = [text("Made", "{{time}}"), list, tags("hay")];
    expect(fillTemplate({ content: "", properties }, words).properties).toEqual([
      text("Made", "09:07"),
      { ...list, value: ["2026-01-05"] },
      tags("hay"),
    ]);
  });

  it("writes dates in other ways", () => {
    expect(formatMoment(words, "DD/MM/YY H:mm ddd MMM M")).toBe("05/01/26 9:07 Mon Jan 1");
    expect(formatMoment(words, "[Day] D")).toBe("Day 5");
  });

  it("adds only the properties a note misses", () => {
    const own = [text("Size", "big"), tags("hay")];
    const added = [text("size", "small"), text("Shop", ""), tags("Hay", "water")];
    expect(joinProperties(own, added)).toEqual([
      text("Size", "big"),
      tags("hay", "water"),
      text("Shop", ""),
    ]);
  });
});
