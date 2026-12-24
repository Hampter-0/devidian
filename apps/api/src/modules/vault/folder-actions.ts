import {
  allows,
  type CreateFolderInput,
  type Folder,
  type UpdateFolderInput,
} from "@devidian/shared";
import type { FoldersRepository } from "./folders.repository.js";
import type { FindVault, VaultScope } from "./vault-home.js";
import { canHold, mayFill, mayMove, type VaultProblem } from "./vault-rules.js";
import { viewFolder } from "./vault-view.js";

export interface FolderActions {
  createFolder: (scope: VaultScope, input: CreateFolderInput) => Promise<Folder | VaultProblem>;
  updateFolder: (
    scope: VaultScope,
    id: string,
    input: UpdateFolderInput,
  ) => Promise<Folder | VaultProblem>;
  removeFolder: (scope: VaultScope, id: string) => Promise<VaultProblem | undefined>;
}

interface FolderParts {
  vaultOf: FindVault;
  folders: FoldersRepository;
}

export function createFolderActions({ vaultOf, folders }: FolderParts): FolderActions {
  async function enterFolder(scope: VaultScope, id: string) {
    const room = await vaultOf(scope);
    const stored = room && (await folders.list(room.vaultId)).find((folder) => folder.id === id);
    const level = stored && room.levelIn(id);
    return level && { room, stored, level };
  }

  return {
    createFolder: async (scope, input) => {
      const room = await vaultOf(scope);
      if (!room) {
        return "not-found";
      }
      if (!(await canHold(folders, room.vaultId, input.parentId))) {
        return "invalid-folder";
      }
      if (!mayFill(room, input.parentId)) {
        return "forbidden";
      }
      const made = await folders.create(room.vaultId, input);
      return (made && { ...made, level: "editor" }) ?? "not-found";
    },
    updateFolder: async (scope, id, input) => {
      const at = await enterFolder(scope, id);
      if (!at) {
        return "not-found";
      }
      const { room, stored, level } = at;
      if (!(await canHold(folders, room.vaultId, input.parentId, id))) {
        return "invalid-folder";
      }
      if (!allows(level, "editor") || !mayMove(room, stored.parentId, input.parentId)) {
        return "forbidden";
      }
      const changed = await folders.update(room.vaultId, id, input);
      return (changed && viewFolder(room, changed)[0]) ?? "not-found";
    },
    removeFolder: async (scope, id) => {
      const at = await enterFolder(scope, id);
      if (!at) {
        return "not-found";
      }
      if (!mayFill(at.room, at.stored.parentId)) {
        return "forbidden";
      }
      await folders.remove(at.room.vaultId, id);
      return undefined;
    },
  };
}
