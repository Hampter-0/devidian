import {
  sprintSchema,
  type CreateSprintInput,
  type StartSprintInput,
  type UpdateSprintInput,
} from "@devidian/shared";
import { z } from "zod";
import { apiFetch } from "../../../lib/api.js";

function sprintsPath(projectKey: string) {
  return `/api/projects/${encodeURIComponent(projectKey)}/sprints`;
}

export async function listSprints(projectKey: string) {
  const response = await apiFetch(sprintsPath(projectKey));
  return z.array(sprintSchema).parse(await response.json());
}

export async function createSprint(projectKey: string, input: CreateSprintInput) {
  const response = await apiFetch(sprintsPath(projectKey), "POST", input);
  return sprintSchema.parse(await response.json());
}

export async function updateSprint(projectKey: string, id: string, changes: UpdateSprintInput) {
  await apiFetch(`${sprintsPath(projectKey)}/${id}`, "PATCH", changes);
}

export async function startSprint(projectKey: string, id: string, days: StartSprintInput) {
  await apiFetch(`${sprintsPath(projectKey)}/${id}/start`, "POST", days);
}

// Its open tasks go to another sprint, or to the backlog without one.
export async function completeSprint(projectKey: string, id: string, moveTo: string | null) {
  await apiFetch(`${sprintsPath(projectKey)}/${id}/complete`, "POST", { moveTo });
}

export async function deleteSprint(projectKey: string, id: string) {
  await apiFetch(`${sprintsPath(projectKey)}/${id}`, "DELETE");
}
