import {
  myTasksSchema,
  savedViewSchema,
  type CreateViewInput,
  type TaskFilter,
  type UpdateViewInput,
} from "@devidian/shared";
import { z } from "zod";
import { apiFetch } from "../../../lib/api.js";

export async function listViews() {
  const response = await apiFetch("/api/views");
  return z.array(savedViewSchema).parse(await response.json());
}

export async function createView(input: CreateViewInput) {
  const response = await apiFetch("/api/views", "POST", input);
  return savedViewSchema.parse(await response.json());
}

export async function updateView(id: string, input: UpdateViewInput) {
  const response = await apiFetch(`/api/views/${id}`, "PATCH", input);
  return savedViewSchema.parse(await response.json());
}

export async function deleteView(id: string) {
  await apiFetch(`/api/views/${id}`, "DELETE");
}

// The tasks of every project you see.
export async function listAllTasks(filter: TaskFilter) {
  const response = await apiFetch(`/api/views/tasks?filter=${filter}`);
  return myTasksSchema.parse(await response.json());
}
