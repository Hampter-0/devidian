import { projectCodeSchema } from "@devidian/shared";
import { apiFetch } from "../../../lib/api.js";

export async function getProjectCode(projectKey: string) {
  const response = await apiFetch(`/api/projects/${projectKey}/code`);
  return projectCodeSchema.parse(await response.json());
}

export async function getTaskCode(taskId: string) {
  const response = await apiFetch(`/api/tasks/${taskId}/code`);
  return projectCodeSchema.parse(await response.json());
}
