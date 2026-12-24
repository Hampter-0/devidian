import type {
  AddSharesInput,
  SessionUser,
  Share,
  SharedVault,
  ShareLevel,
  ShareTarget,
} from "@devidian/shared";
import type { NoteNotices } from "../inbox/note-notices.js";
import type { MembersRepository } from "../members/members.repository.js";
import type { TeamsRepository } from "../teams/teams.repository.js";
import type { FoldersRepository } from "./folders.repository.js";
import type { HomesRepository } from "./homes.repository.js";
import type { NotesRepository } from "./notes.repository.js";
import type { ShareRow, SharesRepository } from "./shares.repository.js";
import type { FindVault, VaultScope } from "./vault-home.js";
import { foldersAround } from "./vault-room.js";
import { viewFolder, viewNote } from "./vault-view.js";

// Only who belongs to a vault shares it; the answers are false or undefined for anyone else.
export interface SharingService {
  list: (scope: VaultScope, target: ShareTarget) => Promise<Share[] | undefined>;
  add: (scope: VaultScope, input: AddSharesInput) => Promise<boolean>;
  setLevel: (scope: VaultScope, id: string, level: ShareLevel) => Promise<boolean>;
  remove: (scope: VaultScope, id: string) => Promise<boolean>;
  sharedWith: (actor: SessionUser) => Promise<SharedVault[]>;
}

interface SharingParts {
  vaultOf: FindVault;
  homes: Pick<HomesRepository, "find">;
  folders: Pick<FoldersRepository, "list">;
  notes: Pick<NotesRepository, "list">;
  shares: SharesRepository;
  members: Pick<MembersRepository, "find">;
  teams: Pick<TeamsRepository, "list">;
  notices: Pick<NoteNotices, "shared">;
}

export function createSharingService(parts: SharingParts): SharingService {
  const { vaultOf, homes, folders, notes, shares, members, teams, notices } = parts;

  // The whole company is already in its own vault, so there is nobody to share that with.
  async function shareable(scope: VaultScope) {
    const room = await vaultOf(scope);
    if (!room?.full) {
      return undefined;
    }
    const home = await homes.find(room.vaultId);
    if (!home || home.kind === "company") {
      return undefined;
    }
    return { vaultId: room.vaultId, home };
  }

  // The folders whose shares count for the target, from the inside out; undefined when it is gone.
  async function around(vaultId: string, { noteId, folderId }: ShareTarget) {
    const all = await folders.list(vaultId);
    if (noteId) {
      const note = (await notes.list(vaultId)).find(({ id }) => id === noteId);
      return note && foldersAround(all, note.folderId);
    }
    const found = foldersAround(all, folderId ?? null);
    if (folderId && found.length === 0) {
      return undefined;
    }
    return found;
  }

  // What a share reaches the target through: null for itself, undefined when it doesn't.
  function sourceOf(
    share: ShareRow,
    { noteId, folderId }: ShareTarget,
    path: { id: string; name: string }[],
  ) {
    if (share.noteId === (noteId ?? null) && share.folderId === (folderId ?? null)) {
      return null;
    }
    if (share.noteId) {
      return undefined;
    }
    if (!share.folderId) {
      return "the whole vault";
    }
    return path.find(({ id }) => id === share.folderId)?.name;
  }

  // Guests only see projects.
  async function people(ids: string[], ownerId: string | null) {
    const found = await Promise.all([...new Set(ids)].map((id) => members.find(id)));
    return found.flatMap((member) => {
      if (!member || member.role === "guest" || member.id === ownerId) {
        return [];
      }
      return [member.id];
    });
  }

  return {
    list: async (scope, target) => {
      const found = await shareable(scope);
      const path = found && (await around(found.vaultId, target));
      if (!path) {
        return undefined;
      }
      return (await shares.list(found.vaultId)).flatMap((share) => {
        const via = sourceOf(share, target, path);
        if (via === undefined) {
          return [];
        }
        const { id, level, person, team } = share;
        return [{ id, level, person, team, via }];
      });
    },
    add: async (scope, { target, personIds, teamIds, level }) => {
      const found = await shareable(scope);
      if (!found || !(await around(found.vaultId, target))) {
        return false;
      }
      const { vaultId, home } = found;
      let ownerId: string | null = null;
      if (home.kind === "own") {
        ownerId = home.id;
      }
      const ref = { vaultId, folderId: target.folderId ?? null, noteId: target.noteId ?? null };
      const share = { ...ref, level, createdById: scope.actor.id };
      const readers = await people(personIds, ownerId);
      const sharedTeams = (await teams.list()).filter(({ id }) => teamIds.includes(id));
      const added = [
        ...readers.map((userId) => ({ userId, teamId: null })),
        ...sharedTeams.map(({ id }) => ({ userId: null, teamId: id })),
      ];
      if (added.length === 0) {
        return false;
      }
      const told = [...readers, ...sharedTeams.flatMap(({ memberIds }) => memberIds)];
      await notices.shared(scope.actor.id, ref, told, () =>
        shares.put(added.map((reader) => ({ ...share, ...reader }))),
      );
      return true;
    },
    setLevel: async (scope, id, level) => {
      const found = await shareable(scope);
      return found !== undefined && shares.setLevel(found.vaultId, id, level);
    },
    remove: async (scope, id) => {
      const found = await shareable(scope);
      return found !== undefined && shares.remove(found.vaultId, id);
    },
    sharedWith: async (actor) => {
      const shared: SharedVault[] = [];
      for (const id of await shares.vaultsFor(actor.id)) {
        const room = await vaultOf({ actor, place: { kind: "vault", id } });
        const home = await homes.find(id);
        if (!room || room.full || !home) {
          continue;
        }
        const seenFolders = (await folders.list(id)).flatMap((item) => viewFolder(room, item));
        const seenNotes = (await notes.list(id)).flatMap((item) => viewNote(room, item));
        const items = [
          ...seenFolders
            .filter(({ parentId }) => parentId === null)
            .map((item) => ({ kind: "folder" as const, id: item.id, name: item.name })),
          ...seenNotes
            .filter(({ folderId }) => folderId === null)
            .map((item) => ({ kind: "note" as const, id: item.id, name: item.title })),
        ];
        shared.push({ id, home, whole: room.levelIn(null) !== undefined, items });
      }
      return shared.sort((a, b) => a.home.name.localeCompare(b.home.name));
    },
  };
}
