import { taskImportSchema } from "@devidian/shared";
import { apiFetch } from "../../../lib/api.js";

export function taskFileUrl(projectKey: string) {
  return `/api/projects/${encodeURIComponent(projectKey)}/task-file`;
}

// A dry run only tells what would happen.
export async function importTasks(projectKey: string, file: unknown, dryRun: boolean) {
  const response = await apiFetch(taskFileUrl(projectKey), "POST", { file, dryRun });
  return taskImportSchema.parse(await response.json());
}
