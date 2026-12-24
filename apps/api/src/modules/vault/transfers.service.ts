import type { Transferred, TransferInput } from "@devidian/shared";
import type { FoldersRepository } from "./folders.repository.js";
import type { NotesRepository } from "./notes.repository.js";
import type { Transfer, TransfersRepository } from "./transfers.repository.js";
import type { FindVault, VaultScope } from "./vault-home.js";
import { foldersAround, type VaultRoom } from "./vault-room.js";
import { canHold, mayFill, type VaultProblem } from "./vault-rules.js";

type Result = Transferred | VaultProblem;

export interface TransfersService {
  note: (scope: VaultScope, id: string, input: TransferInput) => Promise<Result>;
  // Takes everything in it along.
  folder: (scope: VaultScope, id: string, input: TransferInput) => Promise<Result>;
}

interface TransfersParts {
  vaultOf: FindVault;
  folders: Pick<FoldersRepository, "list">;
  notes: Pick<NotesRepository, "list">;
  transfers: TransfersRepository;
}

export function createTransfersService(parts: TransfersParts): TransfersService {
  const { vaultOf, folders, notes, transfers } = parts;

  async function problemWith(
    { actor }: VaultScope,
    room: VaultRoom,
    parentId: string | null,
    { vaultId, folderId, copy }: TransferInput,
  ): Promise<VaultProblem | undefined> {
    const target = await vaultOf({ actor, place: { kind: "vault", id: vaultId } });
    if (!target) {
      return "not-found";
    }
    if (vaultId === room.vaultId || !(await canHold(folders, vaultId, folderId))) {
      return "invalid-folder";
    }
    // Who can read it can copy it; moving takes it away from the others.
    if (!mayFill(target, folderId) || (!copy && !mayFill(room, parentId))) {
      return "forbidden";
    }
    return undefined;
  }

  async function carryOut(transfer: Transfer, id: string, copy: boolean): Promise<Transferred> {
    if (copy) {
      return { vaultId: transfer.to, id: await transfers.copy(transfer) };
    }
    await transfers.move(transfer);
    return { vaultId: transfer.to, id };
  }

  return {
    note: async (scope, id, input) => {
      const room = await vaultOf(scope);
      const found = room && (await notes.list(room.vaultId)).find((note) => note.id === id);
      if (!found || !room.levelOf(found)) {
        return "not-found";
      }
      const problem = await problemWith(scope, room, found.folderId, input);
      if (problem) {
        return problem;
      }
      const { vaultId: to, folderId, copy } = input;
      const what = { folderIds: [], noteIds: [id], userId: scope.actor.id };
      return carryOut({ from: room.vaultId, to, folderId, ...what }, id, copy);
    },
    folder: async (scope, id, input) => {
      const room = await vaultOf(scope);
      if (!room) {
        return "not-found";
      }
      const all = await folders.list(room.vaultId);
      const found = all.find((folder) => folder.id === id);
      if (!found || !room.levelIn(id)) {
        return "not-found";
      }
      const problem = await problemWith(scope, room, found.parentId, input);
      if (problem) {
        return problem;
      }
      const isIn = (folderId: string | null) =>
        foldersAround(all, folderId).some((folder) => folder.id === id);
      const inside = all.filter((folder) => folder.id !== id && isIn(folder.id));
      const { vaultId: to, folderId, copy } = input;
      const what = {
        folderIds: [id, ...inside.map((folder) => folder.id)],
        noteIds: (await notes.list(room.vaultId))
          .filter((note) => isIn(note.folderId))
          .map((note) => note.id),
        userId: scope.actor.id,
      };
      return carryOut({ from: room.vaultId, to, folderId, ...what }, id, copy);
    },
  };
}
