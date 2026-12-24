import { fillTemplate, type LocalMoment, type Note, type VaultSettings } from "@devidian/shared";
import type { FoldersRepository } from "./folders.repository.js";
import type { NotesRepository } from "./notes.repository.js";
import type { SettingsRepository } from "./settings.repository.js";
import type { FindVault, VaultScope } from "./vault-home.js";
import type { VaultRoom } from "./vault-room.js";
import { canHold, type VaultProblem } from "./vault-rules.js";
import { viewNote } from "./vault-view.js";

export interface DailyService {
  // The note of a day, which is made when it isn't there yet.
  open: (scope: VaultScope, moment: LocalMoment) => Promise<Note | VaultProblem>;
  configure: (scope: VaultScope, settings: VaultSettings) => Promise<VaultProblem | undefined>;
}

interface DailyParts {
  vaultOf: FindVault;
  folders: Pick<FoldersRepository, "list">;
  notes: Pick<NotesRepository, "list" | "find" | "create">;
  settings: SettingsRepository;
}

export function createDailyService({
  vaultOf,
  folders,
  notes,
  settings,
}: DailyParts): DailyService {
  // Only who belongs to the vault has its daily notes.
  async function enter(scope: VaultScope): Promise<VaultRoom | VaultProblem> {
    const room = await vaultOf(scope);
    if (!room) {
      return "not-found";
    }
    if (!room.full) {
      return "forbidden";
    }
    return room;
  }

  async function idOf(vaultId: string, day: string) {
    return (await notes.list(vaultId)).find(({ title }) => title === day)?.id;
  }

  async function make(vaultId: string, moment: LocalMoment, by: string) {
    const chosen = await settings.find(vaultId);
    const template = chosen?.dailyTemplateId && (await notes.find(vaultId, chosen.dailyTemplateId));
    const note = { title: moment.day, folderId: chosen?.dailyFolderId ?? null };
    if (!template) {
      return notes.create(vaultId, note, by);
    }
    const filled = fillTemplate(template, { ...moment, title: moment.day });
    return notes.create(vaultId, { ...note, ...filled }, by);
  }

  return {
    open: async (scope, moment) => {
      const room = await enter(scope);
      if (typeof room === "string") {
        return room;
      }
      const { vaultId } = room;
      const id =
        (await idOf(vaultId, moment.day)) ??
        (await make(vaultId, moment, scope.actor.id)) ??
        // Someone else made it in the meantime.
        (await idOf(vaultId, moment.day));
      if (!id) {
        return "not-found";
      }
      const found = await notes.find(vaultId, id);
      return (found && viewNote(room, found)[0]) ?? "not-found";
    },
    configure: async (scope, chosen) => {
      const room = await enter(scope);
      if (typeof room === "string") {
        return room;
      }
      const { vaultId } = room;
      for (const folderId of [chosen.templatesFolderId, chosen.dailyFolderId]) {
        if (!(await canHold(folders, vaultId, folderId))) {
          return "invalid-folder";
        }
      }
      if (chosen.dailyTemplateId && !(await notes.find(vaultId, chosen.dailyTemplateId))) {
        return "not-found";
      }
      await settings.save(vaultId, chosen);
      return undefined;
    },
  };
}
