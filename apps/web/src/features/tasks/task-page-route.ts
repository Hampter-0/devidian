import { notFound } from "@tanstack/react-router";
import { ApiError } from "../../lib/api.js";
import { listFields } from "./fields/fields.api.js";
import { listLabels } from "./labels.api.js";
import { loadOtherProjects } from "./other-projects.js";
import { listSections } from "./sections.api.js";
import { getTaskPage } from "./task-extras.api.js";
import type { ProjectInfo } from "./task-list-context.js";
import { listAssignees } from "./tasks.api.js";

function parseRef(ref: string) {
  const dash = ref.lastIndexOf("-");
  const number = Number(ref.slice(dash + 1));
  if (dash < 1 || !Number.isInteger(number)) {
    throw notFound();
  }
  return { key: ref.slice(0, dash).toUpperCase(), number };
}

async function notFoundOn404<T>(load: Promise<T>) {
  try {
    return await load;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      throw notFound();
    }
    throw error;
  }
}

// A task shared with you can be in a project you don't see; it then shows without that part.
async function orEmpty<T>(load: Promise<T[]>): Promise<T[]> {
  try {
    return await load;
  } catch {
    return [];
  }
}

export async function loadTaskPage(ref: string, visible: ProjectInfo[]) {
  const { key, number } = parseRef(ref);
  const { task, subtasks } = await notFoundOn404(getTaskPage(key, number));
  const projectKey = task.projectKey;
  const [sections, labels, people, fields, others] = await Promise.all([
    orEmpty(listSections(projectKey)),
    orEmpty(listLabels(projectKey)),
    orEmpty(listAssignees(projectKey)),
    orEmpty(listFields(projectKey)),
    loadOtherProjects(visible, projectKey),
  ]);
  return { task, tasks: [task, ...subtasks], sections, labels, people, fields, others };
}

export function reloadTaskPage(ref: string) {
  const { key, number } = parseRef(ref);
  return async () => {
    const { task, subtasks } = await getTaskPage(key, number);
    return [task, ...subtasks];
  };
}
