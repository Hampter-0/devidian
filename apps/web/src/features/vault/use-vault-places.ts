import type { SharedVault, Vault, VaultHome } from "@devidian/shared";
import { getRouteApi } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { showProblem } from "../../components/ui/toasts.js";
import { listProjects } from "../projects/projects.api.js";
import { listTeams } from "../teams/teams.api.js";
import { listSharedWithMe } from "./share.api.js";
import { COMPANY_VAULT, MY_VAULT, projectVault, teamVault, vaultById } from "./vault.api.js";

export interface VaultPlace {
  // Where it is on the server.
  base: string;
  label: string;
}

const app = getRouteApi("/_app");

function isHome({ home }: Vault, kind: VaultHome["kind"], id: string) {
  return home.kind === kind && home.id === id;
}

function sharedLabel({ home }: SharedVault) {
  return `${home.name} (shared with you)`;
}

// The other vaults someone can open; undefined while they are looked up.
export function useVaultPlaces(vault: Vault) {
  const { user, workspace } = app.useRouteContext();
  const [found, setFound] = useState<VaultPlace[]>();

  useEffect(() => {
    async function find() {
      const [projects, teams, shared] = await Promise.all([
        listProjects(),
        listTeams(),
        listSharedWithMe(),
      ]);
      const places: VaultPlace[] = [];
      if (!isHome(vault, "own", user.id)) {
        places.push({ base: MY_VAULT, label: "My vault" });
      }
      if (vault.home.kind !== "company") {
        places.push({ base: COMPANY_VAULT, label: workspace.name });
      }
      for (const { id, name, memberIds } of teams) {
        if (memberIds.includes(user.id) && !isHome(vault, "team", id)) {
          places.push({ base: teamVault(id), label: `${name} (team)` });
        }
      }
      for (const { key, name } of projects) {
        if (!isHome(vault, "project", key)) {
          places.push({ base: projectVault(key), label: `${name} (project)` });
        }
      }
      for (const other of shared) {
        if (other.id !== vault.id) {
          places.push({ base: vaultById(other.id), label: sharedLabel(other) });
        }
      }
      return places;
    }
    find().then(setFound, () => {
      showProblem("Could not load the vaults");
    });
  }, [vault, user.id, workspace.name]);

  return found;
}
