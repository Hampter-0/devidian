import { TASK_PRIORITIES, type Field, type Task } from "@devidian/shared";
import { fieldSortValue } from "./fields/field-values.js";
import { fieldIdOfKey, type SortChoice, type SortKey, type ViewSettings } from "./view-settings.js";

export interface SortContext {
  nameOf: (userId: string | null) => string | null;
  projectNameOf: (task: Task) => string | null;
  fieldOf: (fieldId: string) => Field | undefined;
  // Names for the people and items a task's fields point to.
  labelsOf: (task: Task) => Record<string, string>;
}

type SortValue = string | number | null;

function fieldValueOf(task: Task, fieldId: string, context: SortContext): SortValue {
  const field = context.fieldOf(fieldId);
  if (!field) {
    return null;
  }
  return fieldSortValue(field, task.fields[fieldId], context.labelsOf(task));
}

function valueOf(task: Task, key: SortChoice, context: SortContext): SortValue {
  const fieldId = fieldIdOfKey(key);
  if (fieldId) {
    return fieldValueOf(task, fieldId, context);
  }
  const values: Record<SortKey, () => SortValue> = {
    start: () => task.startDate,
    due: () => task.dueDate,
    created: () => task.createdAt,
    creator: () => context.nameOf(task.createdById),
    changed: () => task.updatedAt,
    completed: () => task.completedAt,
    priority: () => TASK_PRIORITIES.indexOf(task.priority),
    name: () => task.title.toLowerCase(),
    likes: () => task.likes.length,
    project: () => context.projectNameOf(task),
  };
  return values[key as SortKey]();
}

function compare(a: SortValue, b: SortValue) {
  if (typeof a === "number" && typeof b === "number") {
    return a - b;
  }
  return String(a).localeCompare(String(b));
}

function directionOf(desc: boolean | undefined) {
  if (desc) {
    return -1;
  }
  return 1;
}

// Tasks without a value go last whichever way the list is sorted; equal ones keep their order.
export function sortTasks(tasks: Task[], settings: ViewSettings, context: SortContext) {
  const { sort } = settings;
  if (!sort) {
    return tasks;
  }
  const direction = directionOf(settings.desc);
  return [...tasks].sort((a, b) => {
    const first = valueOf(a, sort, context);
    const second = valueOf(b, sort, context);
    if (first === null || second === null) {
      return Number(first === null) - Number(second === null);
    }
    return compare(first, second) * direction || a.position - b.position;
  });
}
