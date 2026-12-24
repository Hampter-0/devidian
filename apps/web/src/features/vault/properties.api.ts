import { noteSchema, type RenameTagInput, type SavePropertiesInput } from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";

export async function saveProperties(base: string, noteId: string, input: SavePropertiesInput) {
  const response = await apiFetch(`${base}/notes/${noteId}/properties`, "PUT", input);
  return noteSchema.parse(await response.json()).properties;
}

export async function renameTag(base: string, input: RenameTagInput) {
  await apiFetch(`${base}/tags`, "PATCH", input);
}
