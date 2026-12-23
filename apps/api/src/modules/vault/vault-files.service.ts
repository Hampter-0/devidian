import type { SessionUser } from "@devidian/shared";
import type { Readable } from "node:stream";
import type { StoredFiles } from "../../uploads/stored-files.js";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { VaultFilesRepository } from "./vault-files.repository.js";
import type { FindVault, VaultScope } from "./vault-home.js";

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
  projects: Pick<ProjectsRepository, "findVisible">;
  vaultFiles: VaultFilesRepository;
  files: StoredFiles;
}

const DAY = 24 * 60 * 60 * 1000;

export function createVaultFilesService(parts: VaultFilesParts): VaultFilesService {
  const { vaultOf, projects, vaultFiles, files } = parts;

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
      if (!found || found.ownerId === actor.id) {
        return found;
      }
      if (found.projectKey === null) {
        return undefined;
      }
      const visible = await projects.findVisible(actor.id, found.projectKey);
      return visible && found;
    },
    cleanUp: async (now = new Date()) => {
      await vaultFiles.markUnused(now);
      await vaultFiles.removeUnused(new Date(now.getTime() - DAY));
    },
  };
}
