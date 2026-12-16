import {
  personSchema,
  taskSchema,
  type CreateTaskInput,
  type Task,
  type TaskFilter,
  type UpdateTaskInput,
} from "@devidian/shared";
import { z } from "zod";
import { apiFetch } from "../../lib/api.js";

function tasksPath(projectKey: string) {
  return `/api/projects/${encodeURIComponent(projectKey)}/tasks`;
}

export async function listTasks(projectKey: string, filter: TaskFilter) {
  const response = await apiFetch(`${tasksPath(projectKey)}?filter=${filter}`);
  return z.array(taskSchema).parse(await response.json());
}

export async function createTask(
  projectKey: string,
  title: string,
  place: Omit<CreateTaskInput, "title"> = {},
): Promise<Task> {
  const response = await apiFetch(tasksPath(projectKey), "POST", { title, ...place });
  return taskSchema.parse(await response.json());
}

export async function updateTask(projectKey: string, number: number, changes: UpdateTaskInput) {
  const response = await apiFetch(`${tasksPath(projectKey)}/${String(number)}`, "PATCH", changes);
  return taskSchema.parse(await response.json());
}

export async function deleteTask(projectKey: string, number: number) {
  await apiFetch(`${tasksPath(projectKey)}/${String(number)}`, "DELETE");
}

export async function listAssignees(projectKey: string) {
  const response = await apiFetch(`/api/projects/${encodeURIComponent(projectKey)}/assignees`);
  return z.array(personSchema).parse(await response.json());
}
