import type { SessionUser } from "@devidian/shared";
import { z } from "zod";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { TeamsRepository } from "../teams/teams.repository.js";
import type { FoldersRepository, VaultHome } from "./folders.repository.js";

export type VaultPlace =
  | { kind: "own" }
  | { kind: "company" }
  | { kind: "project"; key: string }
  | { kind: "team"; id: string };

// Whose vault someone asks for.
export interface VaultScope {
  actor: SessionUser;
  place: VaultPlace;
}

// The id of the vault; undefined when this person can't see it.
export type FindVault = (scope: VaultScope) => Promise<string | undefined>;

interface VaultHomeParts {
  projects: Pick<ProjectsRepository, "findVisible">;
  teams: Pick<TeamsRepository, "hasMember">;
  folders: Pick<FoldersRepository, "openVault">;
}

export function createFindVault({ projects, teams, folders }: VaultHomeParts): FindVault {
  async function homeOf({ actor, place }: VaultScope): Promise<VaultHome | undefined> {
    if (place.kind === "own") {
      return { ownerId: actor.id };
    }
    if (place.kind === "company") {
      return { isCompany: true };
    }
    if (place.kind === "team") {
      const known = z.uuid().safeParse(place.id).success;
      if (!known || !(await teams.hasMember(place.id, actor.id))) {
        return undefined;
      }
      return { teamId: place.id };
    }
    const project = await projects.findVisible(actor.id, place.key);
    return project && { projectId: project.id };
  }

  return async (scope) => {
    const home = await homeOf(scope);
    return home && folders.openVault(home);
  };
}
