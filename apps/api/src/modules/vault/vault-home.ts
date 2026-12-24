import type { SessionUser, VaultHome } from "@devidian/shared";
import { z } from "zod";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { TeamsRepository } from "../teams/teams.repository.js";
import type { FoldersRepository } from "./folders.repository.js";
import type { HomeKey, HomesRepository } from "./homes.repository.js";
import type { SharesRepository } from "./shares.repository.js";
import { fullRoom, sharedRoom, type VaultRoom } from "./vault-room.js";

export type VaultPlace =
  | { kind: "own" }
  | { kind: "company" }
  | { kind: "project"; key: string }
  | { kind: "team"; id: string }
  // Any vault by its id, also one that is only shared with you.
  | { kind: "vault"; id: string };

// Whose vault someone asks for.
export interface VaultScope {
  actor: Pick<SessionUser, "id">;
  place: VaultPlace;
}

// Undefined when this person can't see anything of the vault.
export type FindVault = (scope: VaultScope) => Promise<VaultRoom | undefined>;

interface VaultHomeParts {
  projects: Pick<ProjectsRepository, "findVisible">;
  teams: Pick<TeamsRepository, "hasMember">;
  homes: HomesRepository;
  folders: Pick<FoldersRepository, "list">;
  shares: Pick<SharesRepository, "grantsFor">;
}

const uuid = z.uuid();

function placeOf({ kind, id }: VaultHome): Exclude<VaultPlace, { kind: "vault" }> {
  if (kind === "project") {
    return { kind, key: id ?? "" };
  }
  if (kind === "team") {
    return { kind, id: id ?? "" };
  }
  return { kind };
}

export function createFindVault(parts: VaultHomeParts): FindVault {
  const { projects, teams, homes, folders, shares } = parts;

  // The home this person belongs to.
  async function homeFor(
    actor: VaultScope["actor"],
    place: Exclude<VaultPlace, { kind: "vault" }>,
  ): Promise<HomeKey | undefined> {
    if (place.kind === "own") {
      return { ownerId: actor.id };
    }
    if (place.kind === "company") {
      return { isCompany: true };
    }
    if (place.kind === "team") {
      const known = uuid.safeParse(place.id).success;
      if (!known || !(await teams.hasMember(place.id, actor.id))) {
        return undefined;
      }
      return { teamId: place.id };
    }
    const project = await projects.findVisible(actor.id, place.key);
    return project && { projectId: project.id };
  }

  async function belongsTo(actor: VaultScope["actor"], home: VaultHome) {
    if (home.kind === "own") {
      return home.id === actor.id;
    }
    return (await homeFor(actor, placeOf(home))) !== undefined;
  }

  async function findById(actor: VaultScope["actor"], vaultId: string) {
    const home = uuid.safeParse(vaultId).success && (await homes.find(vaultId));
    if (!home) {
      return undefined;
    }
    if (await belongsTo(actor, home)) {
      return fullRoom(vaultId);
    }
    const grants = await shares.grantsFor(vaultId, actor.id);
    if (grants.length === 0) {
      return undefined;
    }
    return sharedRoom(vaultId, grants, await folders.list(vaultId));
  }

  return async ({ actor, place }) => {
    if (place.kind === "vault") {
      return findById(actor, place.id);
    }
    const home = await homeFor(actor, place);
    return home && fullRoom(await homes.open(home));
  };
}
