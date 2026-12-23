import { z } from "zod";
import { getNote, getVault } from "./vault.api.js";

export const vaultSearch = z.object({
  // The id of the open note.
  note: z.string().optional().catch(undefined),
});

export async function loadVault(base: string, noteId: string | undefined) {
  if (noteId === undefined) {
    return { vault: await getVault(base), note: undefined, missing: false };
  }
  const [vault, note] = await Promise.all([getVault(base), getNote(base, noteId)]);
  return { vault, note, missing: note === undefined };
}
