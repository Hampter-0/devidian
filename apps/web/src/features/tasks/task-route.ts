import { taskRef, type Task, type TaskFilter } from "@devidian/shared";
import { z } from "zod";
import { listFields } from "./fields/fields.api.js";
import { listLabels } from "./labels.api.js";
import { loadOtherProjects } from "./other-projects.js";
import { listSections } from "./sections.api.js";
import type { ProjectInfo } from "./task-list-context.js";
import { listAssignees, listTasks } from "./tasks.api.js";
import { viewSettingsSchema, type ViewSettings } from "./view-settings.js";

// The list and the board read the same search params and load the same data.
export const taskViewSearch = viewSettingsSchema.extend({
  // The number of one of the project's own tasks, or the full id of another one, like DEV-12.
  task: z.union([z.coerce.number().int().positive(), z.string()]).optional().catch(undefined),
});

// How the address names the open task of a project's view.
export function taskParam(task: Task | undefined, projectKey: string) {
  if (task?.projectKey === projectKey) {
    return task.number;
  }
  return task && taskRef(task.projectKey, task.number);
}

// The view settings without the open task.
export function settingsOf(search: ViewSettings & { task?: unknown }): ViewSettings {
  const { task: _task, ...settings } = search;
  return settings;
}

export async function loadTaskView(projectKey: string, show: TaskFilter, visible: ProjectInfo[]) {
  const [tasks, sections, labels, people, fields, others] = await Promise.all([
    listTasks(projectKey, show),
    listSections(projectKey),
    listLabels(projectKey),
    listAssignees(projectKey),
    listFields(projectKey),
    loadOtherProjects(visible, projectKey.toUpperCase()),
  ]);
  return { tasks, sections, labels, people, fields, others };
}
