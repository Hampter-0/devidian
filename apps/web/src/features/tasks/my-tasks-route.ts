import {
  taskRef,
  type Field,
  type Label,
  type Person,
  type Task,
  type TaskFilter,
} from "@devidian/shared";
import { z } from "zod";
import { listFields } from "./fields/fields.api.js";
import { listLabels } from "./labels.api.js";
import { listMyTasks } from "./my-tasks.api.js";
import { listSections } from "./sections.api.js";
import type { ProjectInfo } from "./task-list-context.js";
import { taskViewSearch } from "./task-route.js";
import { listAssignees } from "./tasks.api.js";

// Tasks come from several projects, so the open one is named by its full id, like DEV-12.
export const myTasksSearch = taskViewSearch.extend({
  task: z.string().optional().catch(undefined),
});

export function myTaskUrl(task: Task) {
  const ref = taskRef(task.projectKey, task.number);
  return `${window.location.origin}/my-tasks/list?task=${ref}`;
}

async function byKey<T>(keys: string[], load: (key: string) => Promise<T>) {
  const values = await Promise.all(keys.map(load));
  return Object.fromEntries(keys.map((key, index) => [key, values[index]])) as Record<string, T>;
}

// `visible` are the projects you can see, to move tasks to.
export async function loadMyTasks(show: TaskFilter, visible: ProjectInfo[]) {
  const { personalKey, tasks } = await listMyTasks(show);
  const projects: Record<string, ProjectInfo> = {};
  for (const { key, name, color } of visible) {
    projects[key] = { key, name, color };
  }
  for (const { project } of tasks) {
    if (project) {
      projects[project.key] = project;
    }
  }
  const keys = Object.keys(projects);
  const [sections, labels, people, fields, otherLabels, otherPeople, otherFields] =
    await Promise.all([
      listSections(personalKey),
      listLabels(personalKey),
      listAssignees(personalKey),
      listFields(personalKey),
      byKey<Label[]>(keys, listLabels),
      byKey<Person[]>(keys, listAssignees),
      byKey<Field[]>(keys, listFields),
    ]);
  return {
    personalKey,
    tasks,
    sections,
    labels,
    people,
    fields,
    others: { projects, labels: otherLabels, people: otherPeople, fields: otherFields },
  };
}
