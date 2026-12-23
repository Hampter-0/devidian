import {
  linksTo,
  type CreateFolderInput,
  type CreateNoteInput,
  type Folder,
  type Note,
  type NoteMatch,
  type OpenNote,
  type SaveNoteInput,
  type SessionUser,
  type UpdateFolderInput,
  type UpdateNoteInput,
  type Vault,
} from "@devidian/shared";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import { excerptAround } from "./excerpt.js";
import type { FoldersRepository } from "./folders.repository.js";
import type { NotesRepository } from "./notes.repository.js";

export type VaultProblem = "not-found" | "title-taken" | "changed" | "invalid-folder";

// Someone's own vault without a key, otherwise the vault of that project.
export interface VaultScope {
  actor: SessionUser;
  key?: string;
}

export interface VaultService {
  list: (scope: VaultScope) => Promise<Vault | VaultProblem>;
  open: (scope: VaultScope, id: string) => Promise<OpenNote | VaultProblem>;
  search: (scope: VaultScope, words: string) => Promise<NoteMatch[] | VaultProblem>;
  create: (scope: VaultScope, input: CreateNoteInput) => Promise<Note | VaultProblem>;
  duplicate: (scope: VaultScope, id: string) => Promise<Note | VaultProblem>;
  update: (scope: VaultScope, id: string, input: UpdateNoteInput) => Promise<Note | VaultProblem>;
  save: (scope: VaultScope, id: string, input: SaveNoteInput) => Promise<Note | VaultProblem>;
  remove: (scope: VaultScope, id: string) => Promise<boolean>;
  createFolder: (scope: VaultScope, input: CreateFolderInput) => Promise<Folder | VaultProblem>;
  updateFolder: (
    scope: VaultScope,
    id: string,
    input: UpdateFolderInput,
  ) => Promise<Folder | VaultProblem>;
  removeFolder: (scope: VaultScope, id: string) => Promise<boolean>;
}

interface VaultParts {
  projects: Pick<ProjectsRepository, "findVisible">;
  folders: FoldersRepository;
  notes: NotesRepository;
}

const MATCHES = 50;

export function createVaultService({ projects, folders, notes }: VaultParts): VaultService {
  async function vaultOf({ actor, key }: VaultScope) {
    if (key === undefined) {
      return folders.openVault({ ownerId: actor.id });
    }
    const project = await projects.findVisible(actor.id, key);
    if (!project) {
      return undefined;
    }
    return folders.openVault({ projectId: project.id });
  }

  async function read(vaultId: string, id: string): Promise<Note | VaultProblem> {
    return (await notes.find(vaultId, id)) ?? "not-found";
  }

  // "Untitled", or "Untitled 2" when that is taken, and so on.
  async function freeTitle(vaultId: string, wanted: string) {
    const taken = new Set((await notes.list(vaultId)).map(({ title }) => title.toLowerCase()));
    let title = wanted;
    for (let number = 2; taken.has(title.toLowerCase()); number += 1) {
      title = `${wanted} ${String(number)}`;
    }
    return title;
  }

  // A folder can't go into itself or a folder in it.
  async function canHold(vaultId: string, folderId: string | null | undefined, moving?: string) {
    if (!folderId) {
      return true;
    }
    const byId = new Map((await folders.list(vaultId)).map((folder) => [folder.id, folder]));
    const seen = new Set<string>();
    let at = byId.get(folderId);
    const exists = at !== undefined;
    while (at && !seen.has(at.id)) {
      if (at.id === moving) {
        return false;
      }
      seen.add(at.id);
      at = byId.get(at.parentId ?? "");
    }
    return exists;
  }

  async function make(
    vaultId: string,
    input: Parameters<NotesRepository["create"]>[1],
    by: string,
  ) {
    const id = await notes.create(vaultId, input, by);
    if (!id) {
      return "title-taken";
    }
    return read(vaultId, id);
  }

  return {
    list: async (scope) => {
      const vaultId = await vaultOf(scope);
      if (!vaultId) {
        return "not-found";
      }
      const [allFolders, allNotes] = await Promise.all([
        folders.list(vaultId),
        notes.list(vaultId),
      ]);
      return { folders: allFolders, notes: allNotes };
    },
    open: async (scope, id) => {
      const vaultId = await vaultOf(scope);
      const found = vaultId && (await notes.find(vaultId, id));
      if (!found) {
        return "not-found";
      }
      const linking = (await notes.withLinks(vaultId)).filter(
        (other) => other.id !== id && linksTo(other.content, found.title),
      );
      const backlinks = linking.map(({ id: from, title, content }) => ({
        id: from,
        title,
        excerpt: excerptAround(content, `[[${found.title}`),
      }));
      return { ...found, backlinks };
    },
    search: async (scope, words) => {
      const vaultId = await vaultOf(scope);
      if (!vaultId) {
        return "not-found";
      }
      const found = await notes.search(vaultId, words, MATCHES);
      return found.map(({ id, title, content }) => ({
        id,
        title,
        excerpt: excerptAround(content, words),
      }));
    },
    create: async (scope, { title, folderId }) => {
      const vaultId = await vaultOf(scope);
      if (!vaultId) {
        return "not-found";
      }
      if (!(await canHold(vaultId, folderId))) {
        return "invalid-folder";
      }
      const name = title ?? (await freeTitle(vaultId, "Untitled"));
      return make(vaultId, { title: name, folderId }, scope.actor.id);
    },
    duplicate: async (scope, id) => {
      const vaultId = await vaultOf(scope);
      const found = vaultId && (await notes.find(vaultId, id));
      if (!found) {
        return "not-found";
      }
      const { folderId, content } = found;
      const title = await freeTitle(vaultId, `${found.title.slice(0, 180)} copy`);
      return make(vaultId, { title, folderId, content }, scope.actor.id);
    },
    update: async (scope, id, input) => {
      const vaultId = await vaultOf(scope);
      const before = vaultId && (await notes.find(vaultId, id));
      if (!before) {
        return "not-found";
      }
      if (!(await canHold(vaultId, input.folderId))) {
        return "invalid-folder";
      }
      if (input.title && (await notes.titleTaken(vaultId, input.title, id))) {
        return "title-taken";
      }
      await notes.update(vaultId, before, input);
      return read(vaultId, id);
    },
    save: async (scope, id, input) => {
      const vaultId = await vaultOf(scope);
      if (!vaultId) {
        return "not-found";
      }
      const saved = await notes.save(vaultId, id, input, scope.actor.id);
      const now = await read(vaultId, id);
      if (!saved && now !== "not-found") {
        return "changed";
      }
      return now;
    },
    remove: async (scope, id) => {
      const vaultId = await vaultOf(scope);
      return vaultId !== undefined && notes.remove(vaultId, id);
    },
    createFolder: async (scope, input) => {
      const vaultId = await vaultOf(scope);
      if (!vaultId) {
        return "not-found";
      }
      if (!(await canHold(vaultId, input.parentId))) {
        return "invalid-folder";
      }
      return (await folders.create(vaultId, input)) ?? "not-found";
    },
    updateFolder: async (scope, id, input) => {
      const vaultId = await vaultOf(scope);
      if (!vaultId) {
        return "not-found";
      }
      if (!(await canHold(vaultId, input.parentId, id))) {
        return "invalid-folder";
      }
      return (await folders.update(vaultId, id, input)) ?? "not-found";
    },
    removeFolder: async (scope, id) => {
      const vaultId = await vaultOf(scope);
      return vaultId !== undefined && folders.remove(vaultId, id);
    },
  };
}
