import { allows, type Note, type SaveCanvasInput } from "@devidian/shared";
import type { CanvasRepository } from "./canvas.repository.js";
import type { NotesRepository } from "./notes.repository.js";
import type { FindVault, VaultScope } from "./vault-home.js";
import type { VaultProblem } from "./vault-rules.js";
import { viewNote } from "./vault-view.js";

export interface CanvasService {
  save: (scope: VaultScope, id: string, input: SaveCanvasInput) => Promise<Note | VaultProblem>;
}

interface CanvasParts {
  vaultOf: FindVault;
  notes: Pick<NotesRepository, "find">;
  canvases: CanvasRepository;
}

// The drawing next to the text of a note. It has a version of its own, so one person can write
// while another draws.
export function createCanvasService({ vaultOf, notes, canvases }: CanvasParts): CanvasService {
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
      if (!(await canvases.save(room.vaultId, id, input, scope.actor.id))) {
        return "changed";
      }
      const saved = await notes.find(room.vaultId, id);
      return (saved && viewNote(room, saved)[0]) ?? "not-found";
    },
  };
}
