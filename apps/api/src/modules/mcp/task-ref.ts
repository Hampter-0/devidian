import { taskPageSchema } from "@devidian/shared";
import type { ApiClient } from "./api-client.js";
import { projectUrl } from "./project-details.js";
import { ToolProblem } from "./tool-problem.js";

// The address of a task in the API, from a name such as DEV-42 or a link to it.
export function taskUrl(ref: string) {
  const [, key, number] = /([a-z0-9]+)-(\d+)\/?$/i.exec(ref.trim()) ?? [];
  if (!key || !number) {
    throw new ToolProblem(`"${ref}" isn't a task. Use its key and number, such as DEV-42.`);
  }
  return `${projectUrl(key)}/tasks/${number}`;
}

export const openTask = (api: ApiClient, ref: string) => api.get(taskPageSchema, taskUrl(ref));
