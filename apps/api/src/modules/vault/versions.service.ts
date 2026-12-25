import { allows, type Note, type NoteVersion, type OpenNoteVersion } from "@devidian/shared";
import type { NotesRepository } from "./notes.repository.js";
import type { FindVault, VaultScope } from "./vault-home.js";
import type { VaultProblem } from "./vault-rules.js";
import { viewNote } from "./vault-view.js";
import type { VersionsRepository } from "./versions.repository.js";

// Only for who can change the note: an older version can have things in it that were taken out
// before it was shared.
export interface VersionsService {
  list: (scope: VaultScope, noteId: string) => Promise<NoteVersion[] | VaultProblem>;
  open: (scope: VaultScope, noteId: string, id: string) => Promise<OpenNoteVersion | VaultProblem>;
  restore: (scope: VaultScope, noteId: string, id: string) => Promise<Note | VaultProblem>;
  cleanUp: (now?: Date) => Promise<void>;
}

interface VersionsParts {
  vaultOf: FindVault;
  notes: Pick<NotesRepository, "find">;
  versions: VersionsRepository;
}

const DAY = 24 * 60 * 60 * 1000;
const ALL_FOR = 7 * DAY;
const DAILY_FOR = 365 * DAY;

export function createVersionsService(parts: VersionsParts): VersionsService {
  const { vaultOf, notes, versions } = parts;

  async function enter(scope: VaultScope, noteId: string) {
    const room = await vaultOf(scope);
    const stored = room && (await notes.find(room.vaultId, noteId));
    const level = stored && room.levelOf(stored);
    if (!level) {
      return "not-found";
    }
    if (!allows(level, "editor")) {
      return "forbidden";
    }
    return room;
  }

  return {
    list: async (scope, noteId) => {
      const room = await enter(scope, noteId);
      if (typeof room === "string") {
        return room;
      }
      return versions.list(noteId);
    },
    open: async (scope, noteId, id) => {
      const room = await enter(scope, noteId);
      if (typeof room === "string") {
        return room;
      }
      return (await versions.find(noteId, id)) ?? "not-found";
    },
    restore: async (scope, noteId, id) => {
      const room = await enter(scope, noteId);
      if (typeof room === "string") {
        return room;
      }
      if (!(await versions.restore(room.vaultId, noteId, id, scope.actor.id))) {
        return "not-found";
      }
      const now = await notes.find(room.vaultId, noteId);
      return (now && viewNote(room, now)[0]) ?? "not-found";
    },
    cleanUp: (now = new Date()) =>
      versions.thinOut(new Date(now.getTime() - ALL_FOR), new Date(now.getTime() - DAILY_FOR)),
  };
}
