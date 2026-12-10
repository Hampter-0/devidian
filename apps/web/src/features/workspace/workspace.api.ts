import { workspaceSchema, type UpdateWorkspaceInput, type Workspace } from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";

let cached: Workspace | undefined;

async function store(response: Response) {
  cached = workspaceSchema.parse(await response.json());
  return cached;
}

export async function getWorkspace() {
  if (cached) {
    return cached;
  }
  return store(await apiFetch("/api/workspace"));
}

export function clearWorkspaceCache() {
  cached = undefined;
}

export async function renameWorkspace(input: UpdateWorkspaceInput) {
  return store(await apiFetch("/api/workspace", "PATCH", input));
}

export async function uploadLogo(file: File) {
  return store(await apiFetch("/api/workspace/logo", "PUT", file));
}

export async function removeLogo() {
  return store(await apiFetch("/api/workspace/logo", "DELETE"));
}
