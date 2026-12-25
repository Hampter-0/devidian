import { noteSchema, noteVersionSchema, openNoteVersionSchema } from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";

const path = (base: string, noteId: string) => `${base}/notes/${noteId}/versions`;

export async function listVersions(base: string, noteId: string) {
  return noteVersionSchema.array().parse(await (await apiFetch(path(base, noteId))).json());
}

export async function getVersion(base: string, noteId: string, id: string) {
  const response = await apiFetch(`${path(base, noteId)}/${id}`);
  return openNoteVersionSchema.parse(await response.json());
}

export async function restoreVersion(base: string, noteId: string, id: string) {
  const response = await apiFetch(`${path(base, noteId)}/${id}/restore`, "POST");
  return noteSchema.parse(await response.json());
}
