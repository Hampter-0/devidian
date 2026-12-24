import type { Folder, Note, NoteEntry } from "@devidian/shared";
import type { VaultRoom } from "./vault-room.js";

export type StoredFolder = Omit<Folder, "level">;
export type StoredEntry = Omit<NoteEntry, "level">;
export type StoredNote = Omit<Note, "level">;

// A folder this person can't see counts as the top of the vault.
function seenFolder(room: VaultRoom, id: string | null) {
  if (room.levelIn(id) === undefined) {
    return null;
  }
  return id;
}

export function viewFolder(room: VaultRoom, folder: StoredFolder): Folder[] {
  const level = room.levelIn(folder.id);
  if (!level) {
    return [];
  }
  return [{ ...folder, level, parentId: seenFolder(room, folder.parentId) }];
}

export function viewNote<Stored extends StoredEntry>(room: VaultRoom, note: Stored) {
  const level = room.levelOf(note);
  if (!level) {
    return [];
  }
  return [{ ...note, level, folderId: seenFolder(room, note.folderId) }];
}
