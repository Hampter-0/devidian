import { allows, type Vault } from "@devidian/shared";
import { canGoIn, type TreeItem } from "./vault-tree.js";

function levelIn({ folders, level }: Vault, folderId: string | null) {
  if (folderId === null) {
    return level;
  }
  return folders.find(({ id }) => id === folderId)?.level;
}

// Making, moving and deleting change the folder something is in, or the top of the vault.
export function canFill(vault: Vault, folderId: string | null) {
  return allows(levelIn(vault, folderId), "editor");
}

export function canChange(vault: Vault, { kind, id }: TreeItem) {
  if (kind === "folder") {
    return canFill(vault, id);
  }
  return allows(vault.notes.find((note) => note.id === id)?.level, "editor");
}

export function canMoveTo(vault: Vault, item: TreeItem, folderId: string | null) {
  return (
    canFill(vault, item.parentId) &&
    canFill(vault, folderId) &&
    canGoIn(vault.folders, item, folderId)
  );
}

// Everyone already is in the company's vault.
export function canShare({ full, home }: Vault) {
  return full && home.kind !== "company";
}
