import {
  allows,
  fillTemplate,
  linksTo,
  type CreateNoteInput,
  type Note,
  type NoteMatch,
  type OpenNote,
  type SaveNoteInput,
  type UpdateNoteInput,
  type Vault,
} from "@devidian/shared";
import type { NoteNotices } from "../inbox/note-notices.js";
import { excerptAround } from "./excerpt.js";
import type { FoldersRepository } from "./folders.repository.js";
import type { HomesRepository } from "./homes.repository.js";
import type { NotesRepository } from "./notes.repository.js";
import type { FindVault, VaultScope } from "./vault-home.js";
import { createFolderActions, type FolderActions } from "./folder-actions.js";
import { canHold, mayFill, mayMove, type VaultProblem } from "./vault-rules.js";
import type { SettingsRepository } from "./settings.repository.js";
import type { TagsRepository } from "./tags.repository.js";
import { tagsAndNames } from "./vault-tags.js";
import type { VaultRoom } from "./vault-room.js";
import { viewFolder, viewNote } from "./vault-view.js";

export interface VaultService extends FolderActions {
  list: (scope: VaultScope) => Promise<Vault | VaultProblem>;
  open: (scope: VaultScope, id: string) => Promise<OpenNote | VaultProblem>;
  search: (scope: VaultScope, words: string) => Promise<NoteMatch[] | VaultProblem>;
  create: (scope: VaultScope, input: CreateNoteInput) => Promise<Note | VaultProblem>;
  duplicate: (scope: VaultScope, id: string) => Promise<Note | VaultProblem>;
  update: (scope: VaultScope, id: string, input: UpdateNoteInput) => Promise<Note | VaultProblem>;
  save: (scope: VaultScope, id: string, input: SaveNoteInput) => Promise<Note | VaultProblem>;
  remove: (scope: VaultScope, id: string) => Promise<VaultProblem | undefined>;
}

interface VaultParts {
  vaultOf: FindVault;
  homes: Pick<HomesRepository, "find">;
  folders: FoldersRepository;
  notes: NotesRepository;
  tags: Pick<TagsRepository, "list">;
  settings: Pick<SettingsRepository, "find">;
  notices: Pick<NoteNotices, "mentioned">;
}

const MATCHES = 50;

export function createVaultService(parts: VaultParts): VaultService {
  const { vaultOf, homes, folders, notes, tags, settings, notices } = parts;

  async function read(room: VaultRoom, id: string): Promise<Note | VaultProblem> {
    const found = await notes.find(room.vaultId, id);
    return (found && viewNote(room, found)[0]) ?? "not-found";
  }

  async function enterNote(scope: VaultScope, id: string) {
    const room = await vaultOf(scope);
    const stored = room && (await notes.find(room.vaultId, id));
    const level = stored && room.levelOf(stored);
    return level && { room, stored, level };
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

  async function make(
    room: VaultRoom,
    input: Parameters<NotesRepository["create"]>[1],
    by: string,
  ) {
    const id = await notes.create(room.vaultId, input, by);
    if (!id) {
      return "title-taken";
    }
    return read(room, id);
  }

  return {
    list: async (scope) => {
      const room = await vaultOf(scope);
      const home = room && (await homes.find(room.vaultId));
      if (!home) {
        return "not-found";
      }
      const [allFolders, allNotes, tagged, chosen] = await Promise.all([
        folders.list(room.vaultId),
        notes.list(room.vaultId),
        tags.list(room.vaultId),
        settings.find(room.vaultId),
      ]);
      const { tagsById, properties } = tagsAndNames(
        tagged.filter((note) => room.levelOf(note) !== undefined),
      );
      let shownSettings: Vault["settings"] = null;
      if (room.full && chosen) {
        shownSettings = chosen;
      }
      return {
        id: room.vaultId,
        home,
        full: room.full,
        level: room.levelIn(null) ?? null,
        folders: allFolders.flatMap((folder) => viewFolder(room, folder)),
        notes: allNotes.flatMap((note) =>
          viewNote(room, { ...note, tags: tagsById.get(note.id) ?? [] }),
        ),
        properties,
        settings: shownSettings,
      };
    },
    open: async (scope, id) => {
      const at = await enterNote(scope, id);
      if (!at) {
        return "not-found";
      }
      const { room, stored } = at;
      const linking = (await notes.mayLinkTo(room.vaultId, stored.title)).filter(
        (other) =>
          other.id !== id &&
          room.levelOf(other) !== undefined &&
          linksTo(other.content, stored.title),
      );
      const backlinks = linking.map(({ id: from, title, content }) => ({
        id: from,
        title,
        excerpt: excerptAround(content, `[[${stored.title}`),
      }));
      const note = await read(room, id);
      if (typeof note === "string") {
        return note;
      }
      return { ...note, backlinks };
    },
    search: async (scope, words) => {
      const room = await vaultOf(scope);
      if (!room) {
        return "not-found";
      }
      const found = await notes.search(room.vaultId, words);
      return found
        .filter((note) => room.levelOf(note) !== undefined)
        .slice(0, MATCHES)
        .map(({ id, title, content }) => ({ id, title, excerpt: excerptAround(content, words) }));
    },
    create: async (scope, { title, folderId, template }) => {
      const room = await vaultOf(scope);
      if (!room) {
        return "not-found";
      }
      if (!(await canHold(folders, room.vaultId, folderId))) {
        return "invalid-folder";
      }
      if (!mayFill(room, folderId)) {
        return "forbidden";
      }
      const name = title ?? (await freeTitle(room.vaultId, "Untitled"));
      if (!template) {
        return make(room, { title: name, folderId }, scope.actor.id);
      }
      const source = await read(room, template.id);
      if (typeof source === "string") {
        return source;
      }
      const filled = fillTemplate(source, { ...template, title: name });
      return make(room, { title: name, folderId, ...filled }, scope.actor.id);
    },
    duplicate: async (scope, id) => {
      const at = await enterNote(scope, id);
      if (!at) {
        return "not-found";
      }
      const { folderId, content, properties, canvas, title: original } = at.stored;
      if (!mayFill(at.room, folderId)) {
        return "forbidden";
      }
      const title = await freeTitle(at.room.vaultId, `${original.slice(0, 180)} copy`);
      return make(at.room, { title, folderId, content, properties, canvas }, scope.actor.id);
    },
    update: async (scope, id, input) => {
      const at = await enterNote(scope, id);
      if (!at) {
        return "not-found";
      }
      const { room, stored, level } = at;
      if (!(await canHold(folders, room.vaultId, input.folderId))) {
        return "invalid-folder";
      }
      if (!allows(level, "editor") || !mayMove(room, stored.folderId, input.folderId)) {
        return "forbidden";
      }
      if (input.title && (await notes.titleTaken(room.vaultId, input.title, id))) {
        return "title-taken";
      }
      await notes.update(room.vaultId, stored, input);
      return read(room, id);
    },
    save: async (scope, id, input) => {
      const at = await enterNote(scope, id);
      if (!at) {
        return "not-found";
      }
      if (!allows(at.level, "editor")) {
        return "forbidden";
      }
      const saved = await notes.save(at.room.vaultId, id, input, scope.actor.id);
      const now = await read(at.room, id);
      if (!saved && now !== "not-found") {
        return "changed";
      }
      if (saved) {
        const texts = { before: at.stored.content, after: input.content };
        await notices.mentioned(scope.actor.id, { vaultId: at.room.vaultId, noteId: id }, texts);
      }
      return now;
    },
    remove: async (scope, id) => {
      const at = await enterNote(scope, id);
      if (!at) {
        return "not-found";
      }
      if (!mayFill(at.room, at.stored.folderId)) {
        return "forbidden";
      }
      await notes.remove(at.room.vaultId, id);
      return undefined;
    },
    ...createFolderActions({ vaultOf, folders }),
  };
}
