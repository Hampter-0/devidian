import { SHARE_LEVELS, type ShareLevel } from "@devidian/shared";

// What is shared with someone: a note, a folder, or the whole vault when both are null.
export interface Grant {
  folderId: string | null;
  noteId: string | null;
  level: ShareLevel;
}

interface FolderPlace {
  id: string;
  parentId: string | null;
}

interface NotePlace {
  id: string;
  folderId: string | null;
}

// A vault as one person may use it. A level is undefined for what they can't see.
export interface VaultRoom {
  vaultId: string;
  // They belong to it, so they can do everything and share it.
  full: boolean;
  // In a folder, or at the top of the vault for null.
  levelIn: (folderId: string | null) => ShareLevel | undefined;
  levelOf: (note: NotePlace) => ShareLevel | undefined;
}

function strongest(levels: (ShareLevel | undefined)[]) {
  return SHARE_LEVELS.findLast((level) => levels.includes(level));
}

export function fullRoom(vaultId: string): VaultRoom {
  return { vaultId, full: true, levelIn: () => "editor", levelOf: () => "editor" };
}

// A folder and the ones it is in, from the inside out.
export function foldersAround<Folder extends FolderPlace>(folders: Folder[], id: string | null) {
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const around: Folder[] = [];
  let at = byId.get(id ?? "");
  while (at && !around.includes(at)) {
    around.push(at);
    at = byId.get(at.parentId ?? "");
  }
  return around;
}

export function sharedRoom(vaultId: string, grants: Grant[], folders: FolderPlace[]): VaultRoom {
  const everywhere = grants
    .filter(({ folderId, noteId }) => folderId === null && noteId === null)
    .map(({ level }) => level);

  function levelIn(folderId: string | null) {
    const around = foldersAround(folders, folderId).map(({ id }) => id);
    const given = grants.filter((grant) => around.includes(grant.folderId ?? ""));
    return strongest([...everywhere, ...given.map(({ level }) => level)]);
  }

  return {
    vaultId,
    full: false,
    levelIn,
    levelOf: ({ id, folderId }) => {
      const given = grants.filter(({ noteId }) => noteId === id).map(({ level }) => level);
      return strongest([levelIn(folderId), ...given]);
    },
  };
}
