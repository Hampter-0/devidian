import type { Label, Task } from "@devidian/shared";
import { matchesFieldFilter } from "./fields/field-values.js";
import { isDueIn, isWithin } from "./task-dates.js";
import type { ViewSettings } from "./view-settings.js";

export interface FilterContext {
  userId: string;
  today: string;
  // Every label the view knows, so a picked label matches the same name in other projects.
  labels: Label[];
  query: string;
}

type Check = (task: Task, settings: ViewSettings, context: FilterContext) => boolean;

function hasAssignee(task: Task, ids: string[]) {
  if (ids.includes("none") && task.assignees.length === 0) {
    return true;
  }
  return task.assignees.some((person) => ids.includes(person.id));
}

function hasLabel(task: Task, ids: string[], labels: Label[]) {
  const names = labels.filter((label) => ids.includes(label.id)).map(({ name }) => name);
  return task.labels.some((label) => names.includes(label.name));
}

function matchesQuery(task: Task, query: string) {
  const needle = query.trim().toLowerCase();
  if (needle === "") {
    return true;
  }
  const ref = `${task.projectKey}-${String(task.number)}`.toLowerCase();
  return task.title.toLowerCase().includes(needle) || ref.includes(needle);
}

function isInSprint({ sprint }: Task, wanted: string) {
  if (wanted === "current") {
    return sprint?.state === "active";
  }
  return (sprint?.id ?? "none") === wanted;
}

// Each filter only narrows the list when it is set.
const checks: Check[] = [
  (task, { labels }, context) => !labels || hasLabel(task, labels, context.labels),
  (task, { assignees }) => !assignees || hasAssignee(task, assignees),
  (task, { mine }, context) => !mine || hasAssignee(task, [context.userId]),
  (task, { creators }) => !creators || creators.includes(task.createdById ?? ""),
  (task, { priorities }) => !priorities || priorities.includes(task.priority),
  (task, { types }) => !types || types.includes(task.type),
  (task, { projects }) => !projects || task.projects.some(({ key }) => projects.includes(key)),
  (task, { sprint }) => !sprint || isInSprint(task, sprint),
  (task, { start }, context) => !start || isDueIn(task.startDate, start, context.today),
  (task, { due }, context) => !due || isDueIn(task.dueDate, due, context.today),
  (task, { done }, context) => !done || isWithin(task.completedAt, done, context.today),
  (task, { created }, context) => !created || isWithin(task.createdAt, created, context.today),
  (task, { changed }, context) => !changed || isWithin(task.updatedAt, changed, context.today),
  (task, { fields = {} }) =>
    Object.entries(fields).every(([id, picked]) => matchesFieldFilter(task.fields[id], picked)),
  (task, _settings, context) => matchesQuery(task, context.query),
];

export function matchesView(task: Task, settings: ViewSettings, context: FilterContext) {
  return checks.every((check) => check(task, settings, context));
}
