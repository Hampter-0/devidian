import { describe, expect, it } from "vitest";
import { toHref } from "./links.js";
import { parseMarkdown, plainText, toMarkdown } from "./markdown.js";

const again = (markdown: string) => toMarkdown(parseMarkdown(markdown));
const typed = (text: string) => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
});

describe("markdown", () => {
  it.each([
    "**bold** *italic* ~~gone~~ <u>under</u> ==marked== `code`",
    "# One\n\n## Two\n\n### Three",
    "- a\n- b\n  - c\n\n1. x\n2. y",
    "> quote\n\n```\nconst a = 1 < 2;\n```\n\n---\n\nafter",
    "[docs](https://example.com)",
    "a\n\n\n\nb",
  ])("keeps %j as it is", (markdown) => {
    expect(again(markdown)).toBe(markdown);
  });

  it("keeps the cells of a table", () => {
    const table = again("| a | b |\n| --- | --- |\n| 1 | 2 |");
    expect(again(table)).toBe(table);
    expect(plainText(parseMarkdown(table)).split("\n").filter(Boolean)).toEqual([
      "a",
      "b",
      "1",
      "2",
    ]);
  });

  it.each([
    "2 * 3 * 4 and snake_case_name",
    "<div> and <script>alert(1)</script>",
    "<!-- note --> a < b & c",
    "# not a heading",
    "- not a list",
    "+ not a list",
    "1. not a list",
    "> not a quote",
    "---",
    "==not marked==",
    "~~not gone~~",
    "```",
    "&lt; &amp;",
    "    four spaces".replaceAll("    ", "\u00A0".repeat(4)),
    "a | b",
    "C:\\repos\\*",
  ])("keeps typed text %j as text", (text) => {
    expect(parseMarkdown(toMarkdown(typed(text)))).toEqual(typed(text));
  });

  it("keeps a line of dashes under text apart from a heading", () => {
    const lines = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "a" },
            { type: "hardBreak" },
            { type: "text", text: "---" },
          ],
        },
      ],
    };
    expect(parseMarkdown(toMarkdown(lines))).toEqual(lines);
  });

  it("reads line breaks of plain text as line breaks", () => {
    expect(plainText(parseMarkdown("one\ntwo"))).toBe("one\ntwo\n");
  });
});

describe("link addresses", () => {
  it.each([
    ["example.com/a", "https://example.com/a"],
    ["http://example.com", "http://example.com"],
    ["localhost:3000", "https://localhost:3000"],
    ["jane@example.com", "mailto:jane@example.com"],
    ["javascript:alert(1)", undefined],
    ["two words", undefined],
    ["", undefined],
  ])("reads %j as %j", (address, href) => {
    expect(toHref(address)).toBe(href);
  });
});

describe("links to notes", () => {
  it.each([
    "See [[Food]] and [[Food fair|the fair]].",
    "| Note         |\n| ------------ |\n| [[Food]] |",
    "`[[Food]]`",
    "```\n\\[\\[Food\\]\\]\n```",
  ])("keeps %j as it is", (markdown) => {
    expect(toMarkdown(parseMarkdown(markdown))).toBe(markdown);
  });
});

describe("checklists", () => {
  it.each([
    "- [ ] Hay\n- [x] Seeds",
    "- [ ] Food\n  - [x] Hay\n  - [ ] Seeds\n- [ ] Water",
    "- [ ] See [[Food]] and **more**",
    "Before\n\n- [ ] Hay\n\nAfter",
    "- Hay\n- Seeds\n\n1. One\n2. Two",
  ])("keeps %j as it is", (markdown) => {
    expect(toMarkdown(parseMarkdown(markdown))).toBe(markdown);
  });

  it("keeps an item without words, two lines in one, and brackets that are text", () => {
    for (const markdown of ["- [ ] ", "- [ ] Hay\n- [ ] \n- [x] Seeds"]) {
      const once = parseMarkdown(markdown);
      expect(once.content?.[0]?.type).toBe("taskList");
      expect(parseMarkdown(toMarkdown(once))).toEqual(once);
    }
    const text = (words: string) => ({ type: "text", text: words });
    const paragraph = (...content: object[]) => ({ type: "paragraph", content });
    const twoLines = {
      type: "doc",
      content: [
        {
          type: "taskList",
          content: [
            {
              type: "taskItem",
              attrs: { checked: true },
              content: [paragraph(text("Hay"), { type: "hardBreak" }, text("and seeds"))],
            },
            { type: "taskItem", attrs: { checked: false }, content: [paragraph(text("Water"))] },
          ],
        },
      ],
    };
    expect(parseMarkdown(toMarkdown(twoLines))).toEqual(twoLines);
    const brackets = {
      type: "doc",
      content: [
        {
          type: "bulletList",
          content: [{ type: "listItem", content: [paragraph(text("[ ] not a box"))] }],
        },
      ],
    };
    expect(parseMarkdown(toMarkdown(brackets)).content?.[0]?.type).toBe("bulletList");
  });
});
