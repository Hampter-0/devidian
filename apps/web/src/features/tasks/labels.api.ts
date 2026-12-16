import { labelSchema, type CreateLabelInput, type UpdateLabelInput } from "@devidian/shared";
import { z } from "zod";
import { apiFetch } from "../../lib/api.js";

function labelsPath(projectKey: string) {
  return `/api/projects/${encodeURIComponent(projectKey)}/labels`;
}

export async function listLabels(projectKey: string) {
  const response = await apiFetch(labelsPath(projectKey));
  return z.array(labelSchema).parse(await response.json());
}

export async function createLabel(projectKey: string, input: CreateLabelInput) {
  const response = await apiFetch(labelsPath(projectKey), "POST", input);
  return labelSchema.parse(await response.json());
}

export async function updateLabel(projectKey: string, id: string, changes: UpdateLabelInput) {
  const response = await apiFetch(`${labelsPath(projectKey)}/${id}`, "PATCH", changes);
  return labelSchema.parse(await response.json());
}

export async function deleteLabel(projectKey: string, id: string) {
  await apiFetch(`${labelsPath(projectKey)}/${id}`, "DELETE");
}
