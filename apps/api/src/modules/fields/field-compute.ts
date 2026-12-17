import { fieldValueSchema, type Field, type FieldValue, type Person } from "@devidian/shared";
import { computeFormula, type FormulaTask } from "./field-formulas.js";
import type { Referent } from "./references.repository.js";

export interface TaskFields {
  fields: Record<string, FieldValue>;
  fieldLabels: Record<string, string>;
}

// What reference fields point to, and who is assigned to the tasks among them.
export interface Known {
  referents: Map<string, Referent>;
  assignees: Map<string, Person[]>;
}

function stored(task: FormulaTask, fieldId: string | undefined) {
  const parsed = fieldValueSchema.safeParse(task.values.get(fieldId ?? ""));
  if (!parsed.success) {
    return null;
  }
  return parsed.data;
}

// Ids of what still exists; deleted tasks drop out of references.
function referenceIds(value: FieldValue, known: Known) {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((id) => known.referents.has(id));
}

function lookupTarget(referent: Referent | undefined, target: string | undefined, known: Known) {
  if (!referent) {
    return [];
  }
  if (target === "assignees") {
    return (known.assignees.get(referent.id) ?? []).map((person) => person.name);
  }
  if (target === "dueDate") {
    return [referent.dueDate ?? []].flat();
  }
  if (target === "completed") {
    return [String(referent.completed)];
  }
  return [referent.title];
}

function lookupValue(field: Field, task: FormulaTask, known: Known) {
  const ids = referenceIds(stored(task, field.config.referenceFieldId), known);
  return ids.flatMap((id) => lookupTarget(known.referents.get(id), field.config.target, known));
}

function valueOf(
  field: Field,
  task: FormulaTask,
  fields: Map<string, Field>,
  subtasks: FormulaTask[],
  known: Known,
): FieldValue {
  if (field.type === "formula") {
    return computeFormula(field, task, fields, subtasks);
  }
  if (field.type === "lookup") {
    return lookupValue(field, task, known);
  }
  const value = stored(task, field.id);
  if (field.type === "reference" && value !== null) {
    return referenceIds(value, known);
  }
  return value;
}

function isEmpty(value: FieldValue) {
  return value === null || (Array.isArray(value) && value.length === 0);
}

function addLabels(result: TaskFields, value: FieldValue, known: Known) {
  for (const id of referenceIds(value, known)) {
    result.fieldLabels[id] = known.referents.get(id)?.label ?? "";
  }
}

// A task's values for its project's fields, worked-out ones included.
export function computeTaskFields(
  projectFields: Field[],
  task: FormulaTask,
  subtasks: FormulaTask[],
  known: Known,
): TaskFields {
  const fields = new Map(projectFields.map((field) => [field.id, field]));
  const result: TaskFields = { fields: {}, fieldLabels: {} };
  for (const field of projectFields) {
    const value = valueOf(field, task, fields, subtasks, known);
    if (isEmpty(value)) {
      continue;
    }
    result.fields[field.id] = value;
    if (field.type === "reference") {
      addLabels(result, value, known);
    }
  }
  return result;
}
