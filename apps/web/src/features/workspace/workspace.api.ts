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

export async function updateWorkspace(input: UpdateWorkspaceInput) {
  return store(await apiFetch("/api/workspace", "PATCH", input));
}

export type BrandImage = "logo" | "icon";

export async function uploadImage(kind: BrandImage, file: Blob) {
  return store(await apiFetch(`/api/workspace/${kind}`, "PUT", file));
}

export async function removeImage(kind: BrandImage) {
  return store(await apiFetch(`/api/workspace/${kind}`, "DELETE"));
}
