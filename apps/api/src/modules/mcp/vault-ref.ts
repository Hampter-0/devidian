import { sharedVaultSchema, teamSchema, vaultSchema, type Vault } from "@devidian/shared";
import { z } from "zod";
import { findByName } from "./find-by-name.js";
import { projectUrl } from "./project-details.js";
import type { ToolParts } from "./tool-parts.js";
import { ToolProblem } from "./tool-problem.js";

type Parts = Pick<ToolParts, "api" | "me">;

const isId = (value: string) => z.uuid().safeParse(value).success;

// The page of a vault by its id sends you on to where it belongs.
export const noteLink = (appUrl: string, vaultId: string, noteId: string) =>
  `${appUrl}/vault/shared/${vaultId}?note=${noteId}`;

export async function myTeams({ api, me }: Parts) {
  const teams = await api.get(z.array(teamSchema), "/api/teams");
  return teams.filter(({ memberIds }) => memberIds.includes(me.id));
}

export const sharedVaults = ({ api }: Parts) =>
  api.get(z.array(sharedVaultSchema), "/api/shared-with-me");

// The address of a vault in the API, from what list_vaults calls it.
export async function vaultUrl(parts: Parts, ref: string) {
  const wanted = ref.trim();
  if (wanted === "own") {
    return "/api/vault";
  }
  if (wanted === "workspace") {
    return "/api/company/vault";
  }
  if (isId(wanted)) {
    return `/api/vaults/${wanted}`;
  }
  const [, kind, name = ""] = /^(project|team):(.+)$/.exec(wanted) ?? [];
  if (kind === "project") {
    return `${projectUrl(name)}/vault`;
  }
  if (kind === "team") {
    return `/api/teams/${findByName(await myTeams(parts), name, "team").id}/vault`;
  }
  throw new ToolProblem(`There is no vault "${ref}". Use what list_vaults gives.`);
}

export const openVault = ({ api }: Parts, url: string) => api.get(vaultSchema, url);

export async function noteUrl(parts: Parts, vault: string, note: string) {
  const url = await vaultUrl(parts, vault);
  if (isId(note)) {
    return `${url}/notes/${note}`;
  }
  const { notes } = await openVault(parts, url);
  const named = notes.map(({ id, title }) => ({ id, name: title }));
  return `${url}/notes/${findByName(named, note, "note").id}`;
}

// Where a folder is, such as "Docs/Specs"; empty for the top.
export function folderPath({ folders }: Vault, id: string | null) {
  const names: string[] = [];
  let folder = folders.find((one) => one.id === id);
  while (folder) {
    names.unshift(folder.name);
    const { parentId } = folder;
    folder = folders.find((one) => one.id === parentId);
  }
  return names.join("/");
}

export function folderAt(vault: Vault, path: string) {
  const wanted = path.replace(/^\/|\/$/g, "").toLowerCase();
  if (wanted === "") {
    return null;
  }
  const paths = vault.folders.map(({ id }) => ({ id, name: folderPath(vault, id) }));
  return findByName(paths, wanted, "folder").id;
}
