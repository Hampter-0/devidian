import { allows } from "@devidian/shared";
import type { FoldersRepository } from "./folders.repository.js";
import { foldersAround, type VaultRoom } from "./vault-room.js";

export type VaultProblem = "not-found" | "forbidden" | "title-taken" | "changed" | "invalid-folder";

// Making, moving and deleting change the folder something is in, or the top of the vault.
export function mayFill(room: VaultRoom, folderId: string | null) {
  return allows(room.levelIn(folderId), "editor");
}

export function mayMove(room: VaultRoom, from: string | null, to: string | null | undefined) {
  return to === undefined || to === from || (mayFill(room, from) && mayFill(room, to));
}

// A folder can't go into itself or a folder in it.
export async function canHold(
  folders: Pick<FoldersRepository, "list">,
  vaultId: string,
  folderId: string | null | undefined,
  moving?: string,
) {
  if (!folderId) {
    return true;
  }
  const around = foldersAround(await folders.list(vaultId), folderId);
  return around.length > 0 && !around.some(({ id }) => id === moving);
}
