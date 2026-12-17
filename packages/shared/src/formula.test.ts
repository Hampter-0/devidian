import { describe, expect, it } from "vitest";
import { formulaRefs, runFormula, type FormulaContext } from "./formula.js";

function task(values: Record<string, number | string | null>, subtasks: FormulaContext[] = []) {
  return { read: (name: string) => values[name] ?? null, subtasks };
}

describe("formulas", () => {
  it("adds, subtracts, multiplies and divides with the usual order", () => {
    expect(runFormula("2 + 3 * 4", task({}))).toBe(14);
    expect(runFormula("(2 + 3) * 4", task({}))).toBe(20);
    expect(runFormula("Divide({estimate}, 2)", task({ estimate: 5 }))).toBe(2.5);
    expect(runFormula("Multiply(-2, 3)", task({}))).toBe(-6);
  });

  it("does date maths in days", () => {
    const dates = task({ dueDate: "2027-01-10", today: "2027-01-03" });
    expect(runFormula("DateSubtract({dueDate}, {today})", dates)).toBe(7);
    expect(runFormula("DateAdd({dueDate}, 3)", dates)).toBe("2027-01-13");
  });

  it("sums a field over the subtasks", () => {
    const parent = task({}, [task({ "field:a": 2 }), task({ "field:a": 3 }), task({})]);
    expect(runFormula("Rollup({field:a})", parent)).toBe(5);
  });

  it("gives nothing for empty values, division by zero and broken formulas", () => {
    expect(runFormula("{estimate} + 1", task({}))).toBeNull();
    expect(runFormula("Divide(1, 0)", task({}))).toBeNull();
    expect(runFormula("Add(1", task({}))).toBeNull();
    expect(runFormula("Nope(1, 2)", task({}))).toBeNull();
  });

  it("lists the references a formula uses", () => {
    expect(formulaRefs("Add({estimate}, Rollup({field:a}))")).toEqual(["estimate", "field:a"]);
    expect(() => formulaRefs("Add(")).toThrow();
  });
});
