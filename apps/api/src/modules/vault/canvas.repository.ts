import { eq, note, type Database } from "@devidian/db";
import type { SaveCanvasInput } from "@devidian/shared";
import { keepVersion, lockNote } from "./keep-version.js";

export interface CanvasRepository {
  // False when someone else saved it in the meantime.
  save: (vaultId: string, id: string, input: SaveCanvasInput, userId: string) => Promise<boolean>;
}

export function createCanvasRepository(db: Database): CanvasRepository {
  return {
    save: (vaultId, id, { canvas, version }, userId) =>
      db.transaction(async (tx) => {
        const row = await lockNote(tx, vaultId, id);
        if (row?.canvasVersion !== version) {
          return false;
        }
        await keepVersion(tx, row, userId);
        await tx
          .update(note)
          .set({
            canvas,
            canvasVersion: version + 1,
            updatedById: userId,
            updatedAt: new Date(),
          })
          .where(eq(note.id, id));
        return true;
      }),
  };
}
