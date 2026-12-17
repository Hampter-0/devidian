import type { ProjectInfo } from "./task-list-context.js";
import type { Field, Label, Person, Task } from "@devidian/shared";
import { listMyTasks } from "./my-tasks.api.js";
import { fieldColumn, LIST_COLUMNS, type Column } from "./use-list-options.js";
import { matchesView, type FilterContext } from "./task-filters.js";
import type { ViewSettings } from "./view-settings.js";

// Subtasks live in their parent's panel, unless the parent isn't in the view.
export function shownTasks(tasks: Task[], settings: ViewSettings, context: FilterContext) {
  const ids = new Set(tasks.map((task) => task.id));
  return tasks.filter(
    (task) =>
      (task.parentId === null || !ids.has(task.parentId)) && matchesView(task, settings, context),
  );
}

export function myTasksOf(
  workspaceName: string | undefined,
  personalKey: string,
  projects: ProjectInfo[],
) {
  if (workspaceName === undefined) {
    return undefined;
  }
  return { workspaceName, personalKey, projects };
}

export function uniqueByName(labels: Label[]) {
  const seen = new Set<string>();
  return labels.filter((label) => {
    if (seen.has(label.name)) {
      return false;
    }
    seen.add(label.name);
    return true;
  });
}

export function uniquePeople(people: Person[]) {
  return [...new Map(people.map((person) => [person.id, person])).values()].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
}

export function subtasksByParent(tasks: Task[]) {
  const byParent = new Map<string, Task[]>();
  for (const task of [...tasks].sort((a, b) => a.position - b.position)) {
    if (task.parentId) {
      byParent.set(task.parentId, [...(byParent.get(task.parentId) ?? []), task]);
    }
  }
  return byParent;
}

// Tasks with subtasks of their own can't go one level down, nothing goes under itself, and
// subtasks stay in their parent's project.
export function nestable(moving: Task[], parent: Task | undefined, byParent: Map<string, Task[]>) {
  return moving.filter(
    (task) =>
      task.id !== parent?.id && !byParent.has(task.id) && task.projectKey === parent?.projectKey,
  );
}

// My tasks reads its own list again; a project view reads the project's tasks.
export function myTasksReload(others: object | undefined) {
  if (!others) {
    return undefined;
  }
  return async () => (await listMyTasks("all")).tasks;
}

// The built-in columns the user shows, then the view's custom fields.
export function visibleColumns(hidden: string[], myTasks: boolean, fields: Field[]): Column[] {
  const builtIn = LIST_COLUMNS.filter(
    (column) => myTasks || (column !== "projects" && column !== "visibility"),
  );
  const columns: Column[] = [...builtIn, ...fields.map((field) => fieldColumn(field.id))];
  return columns.filter((column) => !hidden.includes(column));
}
