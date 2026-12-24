import {
  projectSchema,
  type CreateProjectInput,
  type DuplicateProjectInput,
  type ProjectAccessInput,
  type UpdateProjectInput,
} from "@devidian/shared";
import { z } from "zod";
import { ApiError, apiFetch } from "../../lib/api.js";

const path = (key: string) => `/api/projects/${encodeURIComponent(key)}`;

export async function listProjects(archived = false) {
  const response = await apiFetch(`/api/projects?archived=${String(archived)}`);
  return z.array(projectSchema).parse(await response.json());
}

// Resolves to undefined when the project doesn't exist or you can't see it.
export async function getProject(key: string) {
  try {
    const response = await apiFetch(path(key));
    return projectSchema.parse(await response.json());
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return undefined;
    }
    throw error;
  }
}

export async function createProject(input: CreateProjectInput) {
  const response = await apiFetch("/api/projects", "POST", input);
  return projectSchema.parse(await response.json());
}

export async function duplicateProject(key: string, input: DuplicateProjectInput) {
  const response = await apiFetch(`${path(key)}/duplicate`, "POST", input);
  return projectSchema.parse(await response.json());
}

export async function updateProject(key: string, input: UpdateProjectInput) {
  const response = await apiFetch(path(key), "PATCH", input);
  return projectSchema.parse(await response.json());
}

export async function setProjectAccess(key: string, input: ProjectAccessInput) {
  await apiFetch(`${path(key)}/access`, "PUT", input);
}

export async function setProjectPinned(key: string, pinned: boolean) {
  let method = "DELETE";
  if (pinned) {
    method = "PUT";
  }
  await apiFetch(`${path(key)}/pin`, method);
}

export async function deleteProject(key: string) {
  await apiFetch(path(key), "DELETE");
}
