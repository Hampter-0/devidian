import { FormulaError, parseFormula, type FormulaNode } from "./formula-parse.js";

export { FormulaError, parseFormula } from "./formula-parse.js";

// A date counts in whole days, so date maths stays exact.
type Value = { kind: "number"; value: number } | { kind: "date"; day: number } | null;

export interface FormulaContext {
  // A task date such as {dueDate}, or a number field such as {field:<id>}; null when empty.
  read: (name: string) => number | string | null;
  // The task's subtasks, for Rollup.
  subtasks: FormulaContext[];
}

export const FORMULA_FUNCTIONS = [
  "DateAdd",
  "DateSubtract",
  "Add",
  "Subtract",
  "Divide",
  "Multiply",
  "Rollup",
] as const;

// Task values a formula can use, besides number fields.
export const FORMULA_TASK_REFS = [
  "dueDate",
  "createdAt",
  "completedAt",
  "today",
  "estimate",
] as const;

const DAY = 86_400_000;

function num(value: number): Value {
  return { kind: "number", value };
}

function fromRaw(raw: number | string | null): Value {
  if (raw === null) {
    return null;
  }
  if (typeof raw === "number") {
    return num(raw);
  }
  const time = Date.parse(raw.slice(0, 10));
  if (Number.isNaN(time)) {
    return null;
  }
  return { kind: "date", day: Math.round(time / DAY) };
}

function add(left: Value, right: Value): Value {
  if (left?.kind === "number" && right?.kind === "number") {
    return num(left.value + right.value);
  }
  if (left?.kind === "date" && right?.kind === "number") {
    return { kind: "date", day: left.day + right.value };
  }
  if (left?.kind === "number" && right?.kind === "date") {
    return add(right, left);
  }
  return null;
}

function subtract(left: Value, right: Value): Value {
  if (left?.kind === "date" && right?.kind === "date") {
    return num(left.day - right.day);
  }
  if (right?.kind === "number") {
    return add(left, num(-right.value));
  }
  return null;
}

function multiply(left: Value, right: Value): Value {
  if (left?.kind === "number" && right?.kind === "number") {
    return num(left.value * right.value);
  }
  return null;
}

function divide(left: Value, right: Value): Value {
  if (left?.kind === "number" && right?.kind === "number" && right.value !== 0) {
    return num(left.value / right.value);
  }
  return null;
}

const OPERATORS = { "+": add, "-": subtract, "*": multiply, "/": divide };

const BINARY: Record<string, (left: Value, right: Value) => Value> = {
  Add: add,
  Subtract: subtract,
  Multiply: multiply,
  Divide: divide,
  DateAdd: add,
  DateSubtract: subtract,
};

function rollup(node: FormulaNode | undefined, context: FormulaContext): Value {
  if (node?.kind !== "ref") {
    throw new FormulaError("Rollup takes one {field}");
  }
  let total = 0;
  for (const subtask of context.subtasks) {
    const value = fromRaw(subtask.read(node.name));
    if (value?.kind === "number") {
      total += value.value;
    }
  }
  return num(total);
}

function call(node: Extract<FormulaNode, { kind: "call" }>, context: FormulaContext): Value {
  if (node.name === "Rollup") {
    return rollup(node.args[0], context);
  }
  const run = BINARY[node.name];
  if (!run) {
    throw new FormulaError(`There is no function called ${node.name}`);
  }
  const [left, right] = node.args;
  if (!left || !right || node.args.length !== 2) {
    throw new FormulaError(`${node.name} takes two values`);
  }
  return run(evaluate(left, context), evaluate(right, context));
}

function evaluate(node: FormulaNode, context: FormulaContext): Value {
  if (node.kind === "number") {
    return num(node.value);
  }
  if (node.kind === "ref") {
    return fromRaw(context.read(node.name));
  }
  if (node.kind === "negate") {
    return multiply(evaluate(node.value, context), num(-1));
  }
  if (node.kind === "op") {
    return OPERATORS[node.op](evaluate(node.left, context), evaluate(node.right, context));
  }
  return call(node, context);
}

function toResult(value: Value): number | string | null {
  if (!value) {
    return null;
  }
  if (value.kind === "number") {
    return value.value;
  }
  return new Date(value.day * DAY).toISOString().slice(0, 10);
}

// The formula's value for one task: a number, a date like 2027-01-05, or null when it can't be worked out.
export function runFormula(expression: string, context: FormulaContext): number | string | null {
  try {
    return toResult(evaluate(parseFormula(expression), context));
  } catch {
    return null;
  }
}

// Every {reference} a formula uses, to check they exist before saving it.
export function formulaRefs(expression: string): string[] {
  const refs: string[] = [];
  function walk(node: FormulaNode) {
    if (node.kind === "ref") {
      refs.push(node.name);
    }
    if (node.kind === "negate") {
      walk(node.value);
    }
    if (node.kind === "op") {
      walk(node.left);
      walk(node.right);
    }
    if (node.kind === "call") {
      node.args.forEach(walk);
    }
  }
  walk(parseFormula(expression));
  return refs;
}
