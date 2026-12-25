import {
  noteMatchSchema,
  noteSchema,
  openNoteSchema,
  transferredSchema,
  vaultImportSchema,
  vaultLinksSchema,
  vaultSchema,
  type CreateFolderInput,
  type SaveCanvasInput,
  type SaveNoteInput,
  type TemplateUse,
  type TransferInput,
  type UpdateFolderInput,
  type UpdateNoteInput,
} from "@devidian/shared";
import { z } from "zod";
import { ApiError, apiFetch } from "../../lib/api.js";
import type { TreeItem } from "./vault-tree.js";

// Where each vault is on the server.
export const MY_VAULT = "/api/vault";
export const COMPANY_VAULT = "/api/company/vault";

// Any vault, also one that is only shared with you.
export function vaultById(id: string) {
  return `/api/vaults/${encodeURIComponent(id)}`;
}

export function teamVault(teamId: string) {
  return `/api/teams/${encodeURIComponent(teamId)}/vault`;
}

export function projectVault(projectKey: string) {
  return `/api/projects/${encodeURIComponent(projectKey.toUpperCase())}/vault`;
}

export async function getVault(base: string) {
  return vaultSchema.parse(await (await apiFetch(base)).json());
}

export async function getNote(base: string, id: string) {
  try {
    const response = await apiFetch(`${base}/notes/${encodeURIComponent(id)}`);
    return openNoteSchema.parse(await response.json());
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return undefined;
    }
    throw error;
  }
}

export async function searchNotes(base: string, words: string) {
  const response = await apiFetch(`${base}/search?q=${encodeURIComponent(words)}`);
  return z.array(noteMatchSchema).parse(await response.json());
}

export async function getLinks(base: string) {
  return vaultLinksSchema.parse(await (await apiFetch(`${base}/links`)).json());
}

interface NewNote {
  title?: string;
  folderId: string | null;
  template?: TemplateUse;
}

export async function createNote(base: string, input: NewNote) {
  const response = await apiFetch(`${base}/notes`, "POST", input);
  return noteSchema.parse(await response.json());
}

export async function duplicateNote(base: string, id: string) {
  const response = await apiFetch(`${base}/notes/${id}/duplicate`, "POST");
  return noteSchema.parse(await response.json());
}

export async function updateNote(base: string, id: string, changes: UpdateNoteInput) {
  const response = await apiFetch(`${base}/notes/${id}`, "PATCH", changes);
  return noteSchema.parse(await response.json());
}

export async function saveNote(base: string, id: string, input: SaveNoteInput) {
  const response = await apiFetch(`${base}/notes/${id}/content`, "PUT", input);
  return noteSchema.parse(await response.json());
}

export async function saveCanvas(base: string, id: string, input: SaveCanvasInput) {
  const response = await apiFetch(`${base}/notes/${id}/canvas`, "PUT", input);
  return noteSchema.parse(await response.json());
}

export function vaultUploadUrl(base: string, name: string) {
  return `${base}/files?${new URLSearchParams({ name }).toString()}`;
}

export async function deleteNote(base: string, id: string) {
  await apiFetch(`${base}/notes/${id}`, "DELETE");
}

export async function createFolder(base: string, input: CreateFolderInput) {
  const response = await apiFetch(`${base}/folders`, "POST", input);
  return z.object({ id: z.string() }).parse(await response.json());
}

export async function updateFolder(base: string, id: string, changes: UpdateFolderInput) {
  await apiFetch(`${base}/folders/${id}`, "PATCH", changes);
}

export async function deleteFolder(base: string, id: string) {
  await apiFetch(`${base}/folders/${id}`, "DELETE");
}

export async function transferItem(
  base: string,
  { kind, id }: Pick<TreeItem, "kind" | "id">,
  input: TransferInput,
) {
  const response = await apiFetch(`${base}/${kind}s/${id}/transfer`, "POST", input);
  return transferredSchema.parse(await response.json());
}

export function vaultExportUrl(base: string) {
  return `${base}/export`;
}

export async function importNotes(base: string, folderId: string | null, file: File) {
  let query = "";
  if (folderId) {
    query = `?${new URLSearchParams({ folderId }).toString()}`;
  }
  // Not every system knows what a zip is called.
  const zip = new Blob([file], { type: "application/zip" });
  const response = await apiFetch(`${base}/import${query}`, "POST", zip);
  return vaultImportSchema.parse(await response.json());
}
