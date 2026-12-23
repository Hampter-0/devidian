import type { SessionUser } from "@devidian/shared";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { FoldersRepository } from "./folders.repository.js";

// Someone's own vault without a key, otherwise the vault of that project.
export interface VaultScope {
  actor: SessionUser;
  key?: string;
}

// The id of the vault; undefined when this person can't see the project.
export type FindVault = (scope: VaultScope) => Promise<string | undefined>;

export function createFindVault(
  projects: Pick<ProjectsRepository, "findVisible">,
  folders: Pick<FoldersRepository, "openVault">,
): FindVault {
  return async ({ actor, key }) => {
    if (key === undefined) {
      return folders.openVault({ ownerId: actor.id });
    }
    const project = await projects.findVisible(actor.id, key);
    if (!project) {
      return undefined;
    }
    return folders.openVault({ projectId: project.id });
  };
}
