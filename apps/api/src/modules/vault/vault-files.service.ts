import type { SessionUser } from "@devidian/shared";
import type { Readable } from "node:stream";
import type { StoredFiles } from "../../uploads/stored-files.js";
import type { VaultFileRow, VaultFilesRepository } from "./vault-files.repository.js";
import type { FindVault, VaultPlace, VaultScope } from "./vault-home.js";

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
  files: StoredFiles;
}

function placeOf({ ownerId, projectKey, teamId }: VaultFileRow): VaultPlace {
  if (ownerId !== null) {
    return { kind: "own" };
  }
  if (projectKey !== null) {
    return { kind: "project", key: projectKey };
  }
  if (teamId !== null) {
    return { kind: "team", id: teamId };
  }
  return { kind: "company" };
}

const DAY = 24 * 60 * 60 * 1000;

export function createVaultFilesService(parts: VaultFilesParts): VaultFilesService {
  const { vaultOf, vaultFiles, files } = parts;

  return {
    upload: async (scope, name, content) => {
      const vaultId = await vaultOf(scope);
      if (!vaultId) {
        return undefined;
      }
      const fileId = await files.store(content);
      return vaultFiles.add({ vaultId, fileId, name, authorId: scope.actor.id });
    },
    find: async (actor, id) => {
      const found = await vaultFiles.find(id);
      const vaultId = found && (await vaultOf({ actor, place: placeOf(found) }));
      if (vaultId !== found?.vaultId) {
        return undefined;
      }
      return found;
    },
    cleanUp: async (now = new Date()) => {
      await vaultFiles.markUnused(now);
      await vaultFiles.removeUnused(new Date(now.getTime() - DAY));
    },
  };
}
