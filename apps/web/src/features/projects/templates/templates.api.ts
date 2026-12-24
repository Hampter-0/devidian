import {
  projectTemplateSchema,
  type CreateTemplateInput,
  type RefreshTemplateInput,
  type UpdateTemplateInput,
} from "@devidian/shared";
import { z } from "zod";
import { apiFetch } from "../../../lib/api.js";

const PATH = "/api/project-templates";

export async function listTemplates() {
  const response = await apiFetch(PATH);
  return z.array(projectTemplateSchema).parse(await response.json());
}

export async function createTemplate(input: CreateTemplateInput) {
  await apiFetch(PATH, "POST", input);
}

export async function updateTemplate(id: string, input: UpdateTemplateInput) {
  await apiFetch(`${PATH}/${id}`, "PATCH", input);
}

// Replaces what is in it with what the project has now.
export async function refreshTemplate(id: string, input: RefreshTemplateInput) {
  await apiFetch(`${PATH}/${id}/content`, "PUT", input);
}

export async function deleteTemplate(id: string) {
  await apiFetch(`${PATH}/${id}`, "DELETE");
}
