import type { InboxVaultItem } from "@devidian/shared";
import type { MembersRepository } from "../members/members.repository.js";
import type { FoldersRepository } from "./folders.repository.js";
import type { HomesRepository } from "./homes.repository.js";
import type { NotesRepository } from "./notes.repository.js";
import type { FindVault } from "./vault-home.js";

// A note, a folder, or the whole vault when both are null.
export interface VaultRef {
  vaultId: string;
  folderId: string | null;
  noteId: string | null;
}

export interface VaultAccess {
  // What this person can open of these, by what refKey gives.
  visible: (userId: string, refs: VaultRef[]) => Promise<Map<string, InboxVaultItem>>;
}

interface VaultAccessParts {
  vaultOf: FindVault;
  homes: Pick<HomesRepository, "find">;
  folders: Pick<FoldersRepository, "list">;
  notes: Pick<NotesRepository, "list">;
  members: Pick<MembersRepository, "find">;
}

export const refKey = ({ vaultId, folderId, noteId }: VaultRef) => noteId ?? folderId ?? vaultId;

export function createVaultAccess(parts: VaultAccessParts): VaultAccess {
  const { vaultOf, homes, folders, notes, members } = parts;

  // Everything this person sees of a vault.
  async function itemsOf(userId: string, vaultId: string): Promise<InboxVaultItem[]> {
    const room = await vaultOf({ actor: { id: userId }, place: { kind: "vault", id: vaultId } });
    if (!room) {
      return [];
    }
    const [home, allFolders, allNotes] = await Promise.all([
      homes.find(vaultId),
      folders.list(vaultId),
      notes.list(vaultId),
    ]);
    const items: InboxVaultItem[] = [
      ...allFolders
        .filter(({ id }) => room.levelIn(id))
        .map(({ id, name }) => ({ vaultId, kind: "folder" as const, id, name })),
      ...allNotes
        .filter((note) => room.levelOf(note))
        .map(({ id, title }) => ({ vaultId, kind: "note" as const, id, name: title })),
    ];
    if (home && room.levelIn(null)) {
      items.push({ vaultId, kind: "vault", id: vaultId, name: `The vault of ${home.name}` });
    }
    return items;
  }

  return {
    visible: async (userId, refs) => {
      if (refs.length === 0) {
        return new Map();
      }
      // Guests only see projects.
      const member = await members.find(userId);
      if (!member || member.role === "guest") {
        return new Map();
      }
      const wanted = new Set(refs.map(refKey));
      const vaultIds = [...new Set(refs.map(({ vaultId }) => vaultId))];
      const items = (await Promise.all(vaultIds.map((id) => itemsOf(userId, id)))).flat();
      return new Map(items.filter(({ id }) => wanted.has(id)).map((item) => [item.id, item]));
    },
  };
}
