import { FORMULA_TASK_REFS, type Field } from "@devidian/shared";

export interface FormulaInput {
  ref: string;
  label: string;
}

const TASK_INPUTS: Record<(typeof FORMULA_TASK_REFS)[number], string> = {
  dueDate: "Due date",
  createdAt: "Created on",
  completedAt: "Completed on",
  today: "Today",
  estimate: "Estimate",
};

// What a formula can read: task dates and the estimate, and the project's number and date fields.
export function formulaInputs(fields: Field[], editing?: Field): FormulaInput[] {
  const own = FORMULA_TASK_REFS.map((ref) => ({ ref, label: TASK_INPUTS[ref] }));
  const numbers = fields
    .filter((field) => ["number", "date", "formula"].includes(field.type))
    .filter((field) => field.id !== editing?.id)
    .map((field) => ({ ref: `field:${field.id}`, label: field.name }));
  return [...own, ...numbers];
}

export const OPERATORS = [
  { value: "+", label: "Add" },
  { value: "-", label: "Subtract" },
  { value: "/", label: "Divide" },
  { value: "*", label: "Multiply" },
];

export interface SimpleFormula {
  left: string;
  op: string;
  right: string;
}

const SIMPLE = /^\{([^}]+)\} ([-+*/]) \{([^}]+)\}$/;

// A formula the two-field builder can show, or undefined when it needs the advanced editor.
export function simpleOf(expression: string): SimpleFormula | undefined {
  if (expression === "") {
    return { left: "", op: "+", right: "" };
  }
  const match = SIMPLE.exec(expression);
  if (!match) {
    return undefined;
  }
  const [, left = "", op = "+", right = ""] = match;
  return { left, op, right };
}

export function expressionOf({ left, op, right }: SimpleFormula) {
  if (!left || !right) {
    return "";
  }
  return `{${left}} ${op} {${right}}`;
}

function swapRefs(expression: string, swap: (name: string) => string | undefined) {
  return expression.replace(/\{([^}]*)\}/g, (whole, name: string) => {
    const swapped = swap(name.trim());
    if (swapped === undefined) {
      return whole;
    }
    return `{${swapped}}`;
  });
}

// The editor shows {Due date} and {Hours}; the field saves {dueDate} and {field:<id>}.
export function namedExpression(expression: string, inputs: FormulaInput[]) {
  return swapRefs(expression, (ref) => inputs.find((input) => input.ref === ref)?.label);
}

export function refExpression(expression: string, inputs: FormulaInput[]) {
  return swapRefs(expression, (label) => inputs.find((input) => input.label === label)?.ref);
}
