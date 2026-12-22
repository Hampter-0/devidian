import { sectionSchema, type Section, type UpdateSectionInput } from "@devidian/shared";
import { z } from "zod";
import { apiFetch } from "../../lib/api.js";

function sectionsPath(projectKey: string) {
  return `/api/projects/${encodeURIComponent(projectKey)}/sections`;
}

export async function listSections(projectKey: string) {
  const response = await apiFetch(sectionsPath(projectKey));
  return z.array(sectionSchema).parse(await response.json());
}

export async function createSection(
  projectKey: string,
  name: string,
  position?: number,
): Promise<Section> {
  const response = await apiFetch(sectionsPath(projectKey), "POST", { name, position });
  return sectionSchema.parse(await response.json());
}

export async function updateSection(projectKey: string, id: string, changes: UpdateSectionInput) {
  const response = await apiFetch(`${sectionsPath(projectKey)}/${id}`, "PATCH", changes);
  return sectionSchema.parse(await response.json());
}

export async function deleteSection(projectKey: string, id: string) {
  await apiFetch(`${sectionsPath(projectKey)}/${id}`, "DELETE");
}
