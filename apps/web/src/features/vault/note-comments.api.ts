import { noteCommentSchema } from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";

const urlOf = (base: string, noteId: string) => `${base}/notes/${noteId}/comments`;

export async function listNoteComments(base: string, noteId: string) {
  const response = await apiFetch(urlOf(base, noteId));
  return noteCommentSchema.array().parse(await response.json());
}

export async function addNoteComment(base: string, noteId: string, text: string) {
  await apiFetch(urlOf(base, noteId), "POST", { text });
}

export async function editNoteComment(base: string, noteId: string, id: string, text: string) {
  await apiFetch(`${urlOf(base, noteId)}/${id}`, "PATCH", { text });
}

export async function deleteNoteComment(base: string, noteId: string, id: string) {
  await apiFetch(`${urlOf(base, noteId)}/${id}`, "DELETE");
}
