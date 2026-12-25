import { and, eq, note, type Database } from "@devidian/db";
import type { SaveCanvasInput } from "@devidian/shared";

export interface CanvasRepository {
  // False when someone else saved it in the meantime.
  save: (vaultId: string, id: string, input: SaveCanvasInput, userId: string) => Promise<boolean>;
}

export function createCanvasRepository(db: Database): CanvasRepository {
  return {
    save: async (vaultId, id, { canvas, version }, userId) => {
      const saved = await db
        .update(note)
        .set({
          canvas,
          canvasVersion: version + 1,
          updatedById: userId,
          updatedAt: new Date(),
        })
        .where(and(eq(note.vaultId, vaultId), eq(note.id, id), eq(note.canvasVersion, version)))
        .returning({ id: note.id });
      return saved.length > 0;
    },
  };
}
