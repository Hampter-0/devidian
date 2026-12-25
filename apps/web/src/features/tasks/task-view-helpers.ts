import type { ProjectInfo } from "./task-list-context.js";
import type { Field, Label, Person, Task, TaskSprint } from "@devidian/shared";
import { listMyTasks } from "./my-tasks.api.js";
import { builtInColumns, fieldColumn, type Column } from "./use-list-options.js";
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

export function projectsBesides(viewKey: string, tasks: Task[]) {
  const byId = new Map(tasks.map((task) => [task.id, task]));
  return (task: Task): ProjectInfo[] => {
    const root = byId.get(task.parentId ?? "") ?? task;
    return root.projects.filter((project) => project.key !== viewKey);
  };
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

function namedSprint({ sprint, projectKey }: Task, myTasks: boolean): TaskSprint[] {
  if (!sprint) {
    return [];
  }
  if (!myTasks) {
    return [sprint];
  }
  return [{ ...sprint, name: `${sprint.name} (${projectKey})` }];
}

// The sprints its tasks are in, the current one first. My tasks can have a "Sprint 1" of several projects.
export function sprintsIn(tasks: Task[], myTasks: boolean) {
  const sprints = tasks.flatMap((task) => namedSprint(task, myTasks));
  const unique = [...new Map(sprints.map((sprint) => [sprint.id, sprint])).values()];
  const rank = ({ state }: TaskSprint) => ["active", "planned", "completed"].indexOf(state);
  return unique.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}

// A new task goes in the sprint the view is filtered on, so it doesn't disappear at once.
export function sprintToAddTo({ sprint }: ViewSettings, myTasks: boolean, sprints: TaskSprint[]) {
  const over = sprints.some(({ id, state }) => id === sprint && state === "completed");
  if (sprint === "none" || myTasks || over) {
    return undefined;
  }
  return sprint;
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
export function myTasksReload(mine: boolean) {
  if (!mine) {
    return undefined;
  }
  return async () => (await listMyTasks("all")).tasks;
}

// The built-in columns the user shows, then the view's custom fields.
export function visibleColumns(
  hidden: string[],
  scope: { myTasks: boolean; across: boolean },
  fields: Field[],
  layout?: Layout,
): Column[] {
  const columns: Column[] = [
    ...builtInColumns({ ...scope, sprints: layout === "sprints" }),
    ...fields.map((field) => fieldColumn(field.id)),
  ];
  return columns.filter((column) => !hidden.includes(column));
}

export type Layout = "list" | "board" | "calendar" | "timeline" | "sprints";

// My tasks keeps one set of options; projects each their own, and the other layouts theirs apart from lists.
export function optionsName(projectKey: string, myTasks: boolean, layout: Layout) {
  const parts = [projectKey];
  if (myTasks) {
    parts[0] = "my-tasks";
  }
  if (layout !== "list") {
    parts.push(layout);
  }
  return parts.join(":");
}

// In My tasks the tasks without a section are the ones that were just assigned to you.
export function looseNameOf(myTasks: boolean) {
  if (myTasks) {
    return "Recently assigned";
  }
  return "No section";
}
