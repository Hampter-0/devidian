import { describe, expect, it } from "vitest";
import { parseMarkdown, plainText, toMarkdown } from "./markdown.js";
import { headingsIn, partOf } from "./note-part.js";

const parse = (text: string) => parseMarkdown(text, { embeds: true });

describe("an embed in markdown", () => {
  it("stays the same when it is read and written", () => {
    const texts = [
      "![[Food]]",
      "![[Food#Hay and *seeds*]]",
      "Before ![[Food]] after",
      "- ![[Food]]\n- [[Food]]",
      "> ![[snake_case]]",
      "![[Food]]\n\n![[Wheel]]",
    ];
    for (const text of texts) {
      expect(toMarkdown(parse(text))).toBe(text);
    }
  });

  it("keeps a table whole", () => {
    const table = "| A | B |\n| --- | --- |\n| ![[Food\\|snacks]] | Hay |";
    const once = parse(table);
    expect(JSON.stringify(once)).toContain('"words":"snacks"');
    expect(parse(toMarkdown(once))).toEqual(once);
  });

  it("is only text in code, and where notes can't show", () => {
    const code = "`![[Food]]`\n\n```\n![[Food]]\n```";
    expect(JSON.stringify(parse(code))).not.toContain("noteEmbed");
    const plain = parseMarkdown("See ![[Food#Hay]]");
    expect(JSON.stringify(plain)).not.toContain("noteEmbed");
    expect(plainText(plain)).toBe("See ![[Food#Hay]]\n");
    expect(toMarkdown(plain)).toBe("See ![[Food#Hay]]");
  });
});

describe("a part of a note", () => {
  const note =
    "Intro\n\n# Food\n\nMuch\n\n## Hay\n\n- [ ] Buy\n\n## Seeds\n\nFew\n\n# Wheel [new]\n\nFast";

  it("goes from a heading to the next as large", () => {
    expect(headingsIn(note)).toEqual(["Food", "Hay", "Seeds", "Wheel new"]);
    expect(partOf(note, "hay")).toBe("## Hay\n\n- [ ] Buy");
    expect(partOf(note, "Food")).toBe("# Food\n\nMuch\n\n## Hay\n\n- [ ] Buy\n\n## Seeds\n\nFew");
    expect(partOf(note, "Food#Seeds")).toBe("## Seeds\n\nFew");
    expect(partOf(note, "Wheel new")).toBe("# Wheel \\[new\\]\n\nFast");
    expect(partOf(note, "Cage")).toBeUndefined();
  });
});
