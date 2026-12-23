import type { Folder, Vault } from "@devidian/shared";

const byName = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

export function foldersIn({ folders }: Vault, parentId: string | null) {
  return folders
    .filter((folder) => folder.parentId === parentId)
    .sort((a, b) => byName.compare(a.name, b.name));
}

export function notesIn({ notes }: Vault, folderId: string | null) {
  return notes
    .filter((note) => note.folderId === folderId)
    .sort((a, b) => byName.compare(a.title, b.title));
}

// A folder and the ones it is in, from the top down.
export function pathTo(folders: Folder[], id: string | null): Folder[] {
  const folder = folders.find((item) => item.id === id);
  if (!folder) {
    return [];
  }
  return [...pathTo(folders, folder.parentId), folder];
}

export function pathName(folders: Folder[], id: string) {
  return pathTo(folders, id)
    .map(({ name }) => name)
    .join(" / ");
}

export function isInside(folders: Folder[], id: string | null, folderId: string) {
  return pathTo(folders, id).some((folder) => folder.id === folderId);
}

export interface TreeItem {
  kind: "folder" | "note";
  id: string;
  name: string;
  // The folder it is in.
  parentId: string | null;
}

export function canGoIn(folders: Folder[], item: TreeItem, folderId: string | null) {
  if (item.parentId === folderId) {
    return false;
  }
  return item.kind === "note" || !isInside(folders, folderId, item.id);
}
