import type { TaskFilter } from "@devidian/shared";
import { z } from "zod";
import { listFields } from "./fields/fields.api.js";
import { listLabels } from "./labels.api.js";
import { listSections } from "./sections.api.js";
import { listAssignees, listTasks } from "./tasks.api.js";
import { viewSettingsSchema, type ViewSettings } from "./view-settings.js";

// The list and the board read the same search params and load the same data.
export const taskViewSearch = viewSettingsSchema.extend({
  task: z.coerce.number().int().positive().optional().catch(undefined),
});

// The view settings without the open task.
export function settingsOf(search: ViewSettings & { task?: unknown }): ViewSettings {
  const { task: _task, ...settings } = search;
  return settings;
}

export async function loadTaskView(projectKey: string, show: TaskFilter) {
  const [tasks, sections, labels, people, fields] = await Promise.all([
    listTasks(projectKey, show),
    listSections(projectKey),
    listLabels(projectKey),
    listAssignees(projectKey),
    listFields(projectKey),
  ]);
  return { tasks, sections, labels, people, fields };
}
