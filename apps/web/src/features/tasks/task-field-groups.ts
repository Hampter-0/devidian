import { TASK_PRIORITIES, type Field, type Task } from "@devidian/shared";
import { fieldText } from "./fields/field-format.js";
import { isEmptyValue } from "./fields/field-values.js";
import { PRIORITY_LABELS } from "./priority-labels.js";
import { dueRangeOf } from "./task-dates.js";
import { fieldIdOfKey, type DueRange, type GroupChoice, type GroupKey } from "./view-settings.js";

// A group of tasks that share a value, such as a priority; it isn't a section you can edit.
export interface FieldGroup {
  id: string;
  title: string;
  tasks: Task[];
}

export interface GroupContext {
  today: string;
  nameOf: (userId: string | null) => string | null;
  projectNameOf: (task: Task) => string | null;
  fieldOf: (fieldId: string) => Field | undefined;
  labelsOf: (task: Task) => Record<string, string>;
}

const DUE_TITLES: Record<DueRange, string> = {
  overdue: "Overdue",
  today: "Today",
  "this-week": "This week",
  "next-week": "Next week",
  later: "Later",
  none: "No due date",
};

interface Keyed {
  id: string;
  title: string;
}

// Several values, such as a multi-select, group under the first.
function fieldKeyOf(task: Task, field: Field | undefined, context: GroupContext): Keyed {
  const value = field && task.fields[field.id];
  if (!field || isEmptyValue(value)) {
    return { id: "none", title: `No ${field?.name ?? "value"}` };
  }
  let first = value ?? null;
  if (Array.isArray(first)) {
    first = first.slice(0, 1);
  }
  const title = fieldText(field, first, context.labelsOf(task));
  return { id: JSON.stringify(first), title };
}

function keyOf(task: Task, choice: GroupChoice, context: GroupContext): Keyed {
  const fieldId = fieldIdOfKey(choice);
  if (fieldId) {
    return fieldKeyOf(task, context.fieldOf(fieldId), context);
  }
  const group = choice as GroupKey;
  if (group === "due") {
    const range = dueRangeOf(task.dueDate, context.today);
    return { id: range, title: DUE_TITLES[range] };
  }
  if (group === "priority") {
    return { id: task.priority, title: PRIORITY_LABELS[task.priority] };
  }
  if (group === "assignee") {
    const [first] = task.assignees;
    return { id: first?.id ?? "none", title: first?.name ?? "No assignee" };
  }
  if (group === "creator") {
    const id = task.createdById ?? "none";
    return { id, title: context.nameOf(task.createdById) ?? "Unknown" };
  }
  const name = context.projectNameOf(task);
  return { id: name ?? "none", title: name ?? "No project" };
}

// Options keep the order they have in the field.
function optionOrder(field: Field | undefined, id: string) {
  const index =
    field?.options.findIndex(
      (option) => JSON.stringify(option.id) === id || JSON.stringify([option.id]) === id,
    ) ?? -1;
  if (index < 0) {
    return undefined;
  }
  return String(index).padStart(4, "0");
}

// The order groups show in: by due date and priority as you would plan, the rest by name.
function orderOf(group: GroupChoice, id: string, title: string, context: GroupContext) {
  const fieldId = fieldIdOfKey(group);
  const option = fieldId && optionOrder(context.fieldOf(fieldId), id);
  if (option) {
    return option;
  }
  if (group === "due") {
    return String(Object.keys(DUE_TITLES).indexOf(id));
  }
  if (group === "priority") {
    return String(TASK_PRIORITIES.length - TASK_PRIORITIES.indexOf(id as Task["priority"]));
  }
  if (id === "none") {
    return "￿";
  }
  return title.toLowerCase();
}

// Tasks in the order given; a task with several assignees shows under the first.
// Without a group the view shows its sections instead.
export function groupByField(tasks: Task[], group: GroupChoice | undefined, context: GroupContext) {
  if (!group) {
    return undefined;
  }
  const groups = new Map<string, FieldGroup>();
  for (const task of tasks) {
    const { id, title } = keyOf(task, group, context);
    const found = groups.get(id) ?? { id, title, tasks: [] };
    found.tasks.push(task);
    groups.set(id, found);
  }
  return [...groups.values()].sort((a, b) =>
    orderOf(group, a.id, a.title, context).localeCompare(orderOf(group, b.id, b.title, context)),
  );
}
