import { allows, type Note, type RenameTagInput, type SavePropertiesInput } from "@devidian/shared";
import type { NotesRepository } from "./notes.repository.js";
import type { TagsRepository } from "./tags.repository.js";
import type { FindVault, VaultScope } from "./vault-home.js";
import type { VaultProblem } from "./vault-rules.js";
import { viewNote } from "./vault-view.js";

export interface PropertiesService {
  save: (scope: VaultScope, id: string, input: SavePropertiesInput) => Promise<Note | VaultProblem>;
  // In every note of the vault, so only for who belongs to it.
  renameTag: (scope: VaultScope, input: RenameTagInput) => Promise<VaultProblem | undefined>;
}

interface PropertiesParts {
  vaultOf: FindVault;
  notes: Pick<NotesRepository, "find">;
  tags: Pick<TagsRepository, "saveProperties" | "rename">;
}

export function createPropertiesService({
  vaultOf,
  notes,
  tags,
}: PropertiesParts): PropertiesService {
  return {
    save: async (scope, id, input) => {
      const room = await vaultOf(scope);
      const stored = room && (await notes.find(room.vaultId, id));
      const level = stored && room.levelOf(stored);
      if (!level) {
        return "not-found";
      }
      if (!allows(level, "editor")) {
        return "forbidden";
      }
      if (!(await tags.saveProperties(room.vaultId, id, input, scope.actor.id))) {
        return "changed";
      }
      const saved = await notes.find(room.vaultId, id);
      return (saved && viewNote(room, saved)[0]) ?? "not-found";
    },
    renameTag: async (scope, { from, to }) => {
      const room = await vaultOf(scope);
      if (!room) {
        return "not-found";
      }
      if (!room.full) {
        return "forbidden";
      }
      await tags.rename(room.vaultId, from, to);
      return undefined;
    },
  };
}
