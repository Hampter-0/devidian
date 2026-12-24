import {
  memberSchema,
  shareSchema,
  sharedVaultSchema,
  teamSchema,
  type AddSharesInput,
  type ShareLevel,
  type ShareTarget,
} from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";
import type { TreeItem } from "./vault-tree.js";

// What a share dialog or link is about; without a note or folder it is the whole vault.
export interface ShareSubject extends ShareTarget {
  name: string;
}

export function subjectOf({ kind, id, name }: TreeItem): ShareSubject {
  if (kind === "folder") {
    return { name, folderId: id };
  }
  return { name, noteId: id };
}

export async function listShares(base: string, { noteId, folderId }: ShareTarget) {
  const query = new URLSearchParams();
  if (noteId) {
    query.set("noteId", noteId);
  }
  if (folderId) {
    query.set("folderId", folderId);
  }
  const response = await apiFetch(`${base}/shares?${query.toString()}`);
  return shareSchema.array().parse(await response.json());
}

export async function addShares(base: string, input: AddSharesInput) {
  await apiFetch(`${base}/shares`, "POST", input);
}

export async function changeShare(base: string, id: string, level: ShareLevel) {
  await apiFetch(`${base}/shares/${id}`, "PATCH", { level });
}

export async function removeShare(base: string, id: string) {
  await apiFetch(`${base}/shares/${id}`, "DELETE");
}

// Who something can be shared with.
export async function listReaders() {
  const [members, teams] = await Promise.all([apiFetch("/api/members"), apiFetch("/api/teams")]);
  return {
    members: memberSchema
      .array()
      .parse(await members.json())
      .filter(({ role }) => role !== "guest"),
    teams: teamSchema.array().parse(await teams.json()),
  };
}

export async function listSharedWithMe() {
  const response = await apiFetch("/api/shared-with-me");
  return sharedVaultSchema.array().parse(await response.json());
}
