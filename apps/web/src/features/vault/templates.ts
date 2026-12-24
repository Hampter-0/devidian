import type { Vault } from "@devidian/shared";
import { isInside } from "./vault-tree.js";

const byName = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

// The notes in the templates folder, without the one that is open.
export function templatesOf({ settings, folders, notes }: Vault, openId?: string) {
  const folder = settings?.templatesFolderId;
  if (!folder) {
    return [];
  }
  return notes
    .filter(({ id, folderId }) => id !== openId && isInside(folders, folderId, folder))
    .sort((a, b) => byName.compare(a.title, b.title));
}
