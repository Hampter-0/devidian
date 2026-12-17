import {
  fieldChoiceSchema,
  fieldSchema,
  taskSchema,
  type CreateFieldInput,
  type FieldValue,
  type ReferenceSource,
  type UpdateFieldInput,
} from "@devidian/shared";
import { z } from "zod";
import { apiFetch } from "../../../lib/api.js";

function projectFields(projectKey: string) {
  return `/api/projects/${encodeURIComponent(projectKey)}/fields`;
}

export async function listFields(projectKey: string) {
  const response = await apiFetch(projectFields(projectKey));
  return z.array(fieldSchema).parse(await response.json());
}

export async function createField(projectKey: string, input: CreateFieldInput) {
  const response = await apiFetch(projectFields(projectKey), "POST", input);
  return fieldSchema.parse(await response.json());
}

export async function addLibraryField(projectKey: string, fieldId: string) {
  const response = await apiFetch(`${projectFields(projectKey)}/${fieldId}`, "PUT");
  return fieldSchema.parse(await response.json());
}

export async function removeField(projectKey: string, fieldId: string) {
  await apiFetch(`${projectFields(projectKey)}/${fieldId}`, "DELETE");
}

export async function updateField(fieldId: string, changes: UpdateFieldInput) {
  const response = await apiFetch(`/api/fields/${fieldId}`, "PATCH", changes);
  return fieldSchema.parse(await response.json());
}

export async function listLibrary(query: string) {
  const response = await apiFetch(`/api/fields/library?q=${encodeURIComponent(query)}`);
  return z.array(fieldSchema).parse(await response.json());
}

export async function listChoices(source: ReferenceSource, query: string) {
  const params = `source=${source}&q=${encodeURIComponent(query)}`;
  const response = await apiFetch(`/api/fields/choices?${params}`);
  return z.array(fieldChoiceSchema).parse(await response.json());
}

export async function setFieldValue(
  projectKey: string,
  number: number,
  fieldId: string,
  value: FieldValue,
) {
  const path = `/api/projects/${encodeURIComponent(projectKey)}/tasks/${String(number)}/fields/${fieldId}`;
  const response = await apiFetch(path, "PUT", { value });
  return taskSchema.parse(await response.json());
}
