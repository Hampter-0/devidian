import { allows, type SessionUser } from "@devidian/shared";
import type { Readable } from "node:stream";
import type { StoredFiles } from "../../uploads/stored-files.js";
import type { NotesRepository } from "./notes.repository.js";
import type { VaultFilesRepository } from "./vault-files.repository.js";
import type { FindVault, VaultScope } from "./vault-home.js";
import type { VaultRoom } from "./vault-room.js";

interface FoundFile {
  fileId: string;
  name: string;
  size: number;
}

export interface VaultFilesService {
  // Undefined when the vault or file isn't there for this person.
  upload: (scope: VaultScope, name: string, content: Readable) => Promise<string | undefined>;
  find: (actor: SessionUser, id: string) => Promise<FoundFile | undefined>;
  // Clears files that were in no note for a day, so undoing a deletion brings them back until then.
  cleanUp: (now?: Date) => Promise<void>;
}

interface VaultFilesParts {
  vaultOf: FindVault;
  vaultFiles: VaultFilesRepository;
  notes: Pick<NotesRepository, "list">;
  files: StoredFiles;
}

const DAY = 24 * 60 * 60 * 1000;

export function createVaultFilesService(parts: VaultFilesParts): VaultFilesService {
  const { vaultOf, vaultFiles, notes, files } = parts;

  // A file has no place of its own yet, so being able to change any note is enough.
  async function mayAdd(room: VaultRoom) {
    if (allows(room.levelIn(null), "editor")) {
      return true;
    }
    const all = await notes.list(room.vaultId);
    return all.some((note) => allows(room.levelOf(note), "editor"));
  }

  return {
    upload: async (scope, name, content) => {
      const room = await vaultOf(scope);
      if (!room || !(await mayAdd(room))) {
        return undefined;
      }
      const fileId = await files.store(content);
      return vaultFiles.add({ vaultId: room.vaultId, fileId, name, authorId: scope.actor.id });
    },
    find: async (actor, id) => {
      const file = await vaultFiles.find(id);
      const room = file && (await vaultOf({ actor, place: { kind: "vault", id: file.vaultId } }));
      if (!room) {
        return undefined;
      }
      // Who just added it sees it before the note is saved.
      if (room.full || file.authorId === actor.id) {
        return file;
      }
      const seen = (await vaultFiles.shownIn(file)).some((note) => room.levelOf(note));
      if (!seen) {
        return undefined;
      }
      return file;
    },
    cleanUp: async (now = new Date()) => {
      await vaultFiles.markUnused(now);
      await vaultFiles.removeUnused(new Date(now.getTime() - DAY));
    },
  };
}
