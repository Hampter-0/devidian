import { describe, expect, it } from "vitest";
import { fillMarkdown, fillTitle, fillVariables, variablesIn } from "./project-templates.js";

const words = {
  project: "Cage #2",
  key: "CAGE",
  startDate: "2027-03-01",
  values: { "Client name": "Hampter", empty: " " },
};

describe("the variables of a project template", () => {
  it("fills in the project, its key and the start date", () => {
    expect(fillVariables("{{project}} ({{ KEY }}) {{startdate}}", words)).toBe(
      "Cage #2 (CAGE) 2027-03-01",
    );
    expect(fillVariables("{{start date:D MMMM YYYY}}", words)).toBe("1 March 2027");
  });

  it("fills in own ones whatever their case, and keeps those without a value", () => {
    expect(fillVariables("{{client name}} {{empty}} {{other}}", words)).toBe(
      "Hampter {{empty}} {{other}}",
    );
  });

  it("leaves what is for notes and for other tools", () => {
    const text = "{{title}} {{date:YYYY}} {{time}} ${{ project }} {{ a.b }}";
    expect(fillVariables(text, words)).toBe(text);
    expect(variablesIn([text])).toEqual([]);
  });

  it("gives links the same words as titles", () => {
    expect(fillTitle("{{project}} plan", words)).toBe("Cage 2 plan");
    expect(fillMarkdown("{{project}}: [[{{project}} plan|the plan]]", words)).toBe(
      "Cage #2: [[Cage 2 plan|the plan]]",
    );
  });

  it("lists each variable once, without the backslash of the editor", () => {
    const texts = ["{{Client name}} {{project}}", "{{client name}} {{due\\_day}}"];
    expect(variablesIn(texts)).toEqual(["Client name", "due_day"]);
  });
});
