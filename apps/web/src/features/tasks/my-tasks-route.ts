import type { TaskFilter } from "@devidian/shared";
import { z } from "zod";
import { listFields } from "./fields/fields.api.js";
import { listLabels } from "./labels.api.js";
import { listMyTasks } from "./my-tasks.api.js";
import { loadOtherProjects } from "./other-projects.js";
import { listSections } from "./sections.api.js";
import type { ProjectInfo } from "./task-list-context.js";
import { taskViewSearch } from "./task-route.js";
import { listAssignees } from "./tasks.api.js";

// Tasks come from several projects, so the open one is named by its full id, like DEV-12.
export const myTasksSearch = taskViewSearch.extend({
  task: z.string().optional().catch(undefined),
});

// `visible` are the projects you can see, to add tasks to.
export async function loadMyTasks(show: TaskFilter, visible: ProjectInfo[]) {
  const { personalKey, tasks } = await listMyTasks(show);
  const [sections, labels, people, fields, others] = await Promise.all([
    listSections(personalKey),
    listLabels(personalKey),
    listAssignees(personalKey),
    listFields(personalKey),
    loadOtherProjects(visible, personalKey),
  ]);
  return { personalKey, tasks, sections, labels, people, fields, others };
}
