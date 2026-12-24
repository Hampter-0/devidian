import { noteLinks, type VaultLinks } from "@devidian/shared";
import type { NotesRepository } from "./notes.repository.js";
import type { FindVault, VaultScope } from "./vault-home.js";
import type { VaultProblem } from "./vault-rules.js";

export interface LinksService {
  // Only from notes this person can open.
  list: (scope: VaultScope) => Promise<VaultLinks | VaultProblem>;
}

interface LinksParts {
  vaultOf: FindVault;
  notes: Pick<NotesRepository, "withLinks">;
}

function targetsIn(content: string) {
  const targets = noteLinks(content).map(({ target }) => target);
  return new Map(targets.map((target) => [target.toLowerCase(), target])).values();
}

export function createLinksService({ vaultOf, notes }: LinksParts): LinksService {
  return {
    list: async (scope) => {
      const room = await vaultOf(scope);
      if (!room) {
        return "not-found";
      }
      return (await notes.withLinks(room.vaultId))
        .filter((note) => room.levelOf(note) !== undefined)
        .flatMap(({ id, content }) => [...targetsIn(content)].map((to) => ({ from: id, to })));
    },
  };
}
