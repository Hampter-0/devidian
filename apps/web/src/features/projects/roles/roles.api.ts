import {
  projectPersonSchema,
  projectRoleSchema,
  type ProjectRole,
  type SaveProjectRoleInput,
} from "@devidian/shared";
import { z } from "zod";
import { apiFetch } from "../../../lib/api.js";

export async function listRoles() {
  const response = await apiFetch("/api/project-roles");
  return z.array(projectRoleSchema).parse(await response.json());
}

// Makes a role, or changes the one that is given.
export async function saveRole(input: SaveProjectRoleInput, role?: ProjectRole) {
  if (role) {
    await apiFetch(`/api/project-roles/${role.id}`, "PATCH", input);
    return;
  }
  await apiFetch("/api/project-roles", "POST", input);
}

export async function deleteRole(id: string) {
  await apiFetch(`/api/project-roles/${id}`, "DELETE");
}

export async function listProjectPeople(key: string) {
  const response = await apiFetch(`/api/projects/${key}/people`);
  return z.array(projectPersonSchema).parse(await response.json());
}

export async function setPersonRoles(key: string, userId: string, roleIds: string[]) {
  const url = `/api/projects/${key}/people/${userId}/roles`;
  const response = await apiFetch(url, "PUT", { roleIds });
  return projectPersonSchema.parse(await response.json());
}
