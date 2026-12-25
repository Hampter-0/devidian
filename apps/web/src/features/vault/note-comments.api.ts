import {
  noteCommentSchema,
  type AddNoteCommentInput,
  type ChangeNoteCommentInput,
} from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";

const urlOf = (base: string, noteId: string) => `${base}/notes/${noteId}/comments`;

export async function listNoteComments(base: string, noteId: string) {
  const response = await apiFetch(urlOf(base, noteId));
  return noteCommentSchema.array().parse(await response.json());
}

export async function addNoteComment(base: string, noteId: string, comment: AddNoteCommentInput) {
  await apiFetch(urlOf(base, noteId), "POST", comment);
}

export async function changeNoteComment(
  base: string,
  noteId: string,
  id: string,
  changes: ChangeNoteCommentInput,
) {
  await apiFetch(`${urlOf(base, noteId)}/${id}`, "PATCH", changes);
}

export async function deleteNoteComment(base: string, noteId: string, id: string) {
  await apiFetch(`${urlOf(base, noteId)}/${id}`, "DELETE");
}
