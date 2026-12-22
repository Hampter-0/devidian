import {
  asc,
  customField,
  eq,
  inArray,
  project,
  projectField,
  task,
  taskFieldValue,
  type Database,
} from "@devidian/db";
import type { Field, ReferenceSource } from "@devidian/shared";
import { assigneesByTask } from "../tasks/task-assignees.js";
import { computeTaskFields, type Known, type TaskFields } from "./field-compute.js";
import type { FormulaTask, TaskFacts } from "./field-formulas.js";
import { fieldColumns, toFields } from "./field-rows.js";
import { findReferents, type Referent } from "./references.repository.js";

interface FactsRow extends TaskFacts {
  id: string;
  // Every project the task is in; it has the fields of all of them.
  projectKeys: string[];
}

type Values = Map<string, Map<string, unknown>>;

async function projectFields(db: Database, keys: string[]) {
  const links = await db
    .select({ projectKey: project.key, ...fieldColumns })
    .from(projectField)
    .innerJoin(customField, eq(customField.id, projectField.fieldId))
    .innerJoin(project, eq(project.id, projectField.projectId))
    .where(inArray(project.key, keys))
    .orderBy(asc(projectField.position));
  const unique = new Map(links.map(({ projectKey: _key, ...field }) => [field.id, field]));
  const fields = new Map((await toFields(db, [...unique.values()])).map((f) => [f.id, f]));
  const byKey = new Map<string, Field[]>();
  for (const { projectKey, id } of links) {
    byKey.set(projectKey, [...(byKey.get(projectKey) ?? []), ...[fields.get(id) ?? []].flat()]);
  }
  return byKey;
}

async function subtasksOf(db: Database, parentIds: string[], fields: Field[]) {
  if (!fields.some((field) => field.type === "formula")) {
    return [];
  }
  return db
    .select({
      id: task.id,
      parentId: task.parentId,
      dueDate: task.dueDate,
      createdAt: task.createdAt,
      completedAt: task.completedAt,
      estimate: task.estimate,
    })
    .from(task)
    .where(inArray(task.parentId, parentIds));
}

async function valuesOf(db: Database, taskIds: string[]) {
  const values: Values = new Map();
  const rows = await db
    .select()
    .from(taskFieldValue)
    .where(inArray(taskFieldValue.taskId, taskIds));
  for (const { taskId, fieldId, value } of rows) {
    values.set(taskId, (values.get(taskId) ?? new Map<string, unknown>()).set(fieldId, value));
  }
  return values;
}

async function knownReferents(db: Database, fields: Field[], values: Values): Promise<Known> {
  const wanted = new Map<ReferenceSource, Set<string>>();
  for (const field of fields.filter((item) => item.type === "reference")) {
    const ids = [...values.values()].flatMap((byField) => [byField.get(field.id) ?? []].flat());
    const source = field.config.source ?? "tasks";
    wanted.set(source, new Set([...(wanted.get(source) ?? []), ...ids.map(String)]));
  }
  const found = await Promise.all(
    [...wanted].map(([source, ids]) => findReferents(db, source, { ids: [...ids] })),
  );
  const referents = new Map<string, Referent>(found.flat().map((item) => [item.id, item]));
  const assignees = await assigneesByTask(db, [...(wanted.get("tasks") ?? [])]);
  return { referents, assignees };
}

function formulaTask(row: TaskFacts & { id: string }, values: Values): FormulaTask {
  return { facts: row, values: values.get(row.id) ?? new Map<string, unknown>() };
}

// Every task's custom field values, loaded together for a whole list.
export async function fieldsByTask(db: Database, rows: FactsRow[]) {
  const result = new Map<string, TaskFields>();
  if (rows.length === 0) {
    return result;
  }
  const byKey = await projectFields(db, [...new Set(rows.flatMap((row) => row.projectKeys))]);
  const fields = [...byKey.values()].flat();
  if (fields.length === 0) {
    return result;
  }
  const ids = rows.map((row) => row.id);
  const subtasks = await subtasksOf(db, ids, fields);
  const values = await valuesOf(db, [...ids, ...subtasks.map((subtask) => subtask.id)]);
  const known = await knownReferents(db, fields, values);
  for (const row of rows) {
    const children = subtasks.filter((subtask) => subtask.parentId === row.id);
    const all = row.projectKeys.flatMap((key) => byKey.get(key) ?? []);
    const own = [...new Map(all.map((field) => [field.id, field])).values()];
    const subtaskFacts = children.map((child) => formulaTask(child, values));
    result.set(row.id, computeTaskFields(own, formulaTask(row, values), subtaskFacts, known));
  }
  return result;
}
