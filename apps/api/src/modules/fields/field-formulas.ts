import { fieldValueSchema, runFormula, type Field, type FormulaContext } from "@devidian/shared";

export interface TaskFacts {
  dueDate: string | null;
  createdAt: Date;
  completedAt: Date | null;
  estimate: number | null;
}

// A task's own dates and numbers plus its stored field values, by field id.
export interface FormulaTask {
  facts: TaskFacts;
  values: Map<string, unknown>;
}

function readFact({ facts }: FormulaTask, name: string) {
  if (name === "dueDate") {
    return facts.dueDate;
  }
  if (name === "createdAt") {
    return facts.createdAt.toISOString();
  }
  if (name === "completedAt") {
    return facts.completedAt?.toISOString() ?? null;
  }
  if (name === "today") {
    return new Date().toISOString().slice(0, 10);
  }
  if (name === "estimate") {
    return facts.estimate;
  }
  return null;
}

function numberOrDate(value: unknown) {
  const parsed = fieldValueSchema.safeParse(value);
  if (!parsed.success) {
    return null;
  }
  if (typeof parsed.data === "number" || typeof parsed.data === "string") {
    return parsed.data;
  }
  return null;
}

// Formulas can use other formulas; one that comes back round to itself gives nothing.
export function formulaContext(
  task: FormulaTask,
  fields: Map<string, Field>,
  subtasks: FormulaTask[],
  running = new Set<string>(),
): FormulaContext {
  const context: FormulaContext = {
    subtasks: subtasks.map((subtask) => formulaContext(subtask, fields, [])),
    read: (name) => {
      const field = fields.get(name.replace(/^field:/, ""));
      if (!name.startsWith("field:") || !field) {
        return readFact(task, name);
      }
      if (field.type !== "formula") {
        return numberOrDate(task.values.get(field.id));
      }
      if (running.has(field.id)) {
        return null;
      }
      return runFormula(
        field.config.expression ?? "",
        formulaContext(task, fields, subtasks, new Set([...running, field.id])),
      );
    },
  };
  return context;
}

export function computeFormula(
  field: Field,
  task: FormulaTask,
  fields: Map<string, Field>,
  subtasks: FormulaTask[],
) {
  const context = formulaContext(task, fields, subtasks, new Set([field.id]));
  return runFormula(field.config.expression ?? "", context);
}
