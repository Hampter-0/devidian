import { z } from "zod";
import { getLinks, getNote, getVault } from "./vault.api.js";

export const vaultSearch = z.object({
  // The id of the open note.
  note: z.string().optional().catch(undefined),
  // What the graph is of: the id of a note, or the whole vault.
  graph: z.string().optional().catch(undefined),
});

export type VaultSearch = z.infer<typeof vaultSearch>;

export const WHOLE_VAULT = "all";

export async function loadVault(base: string, { note: noteId, graph: around }: VaultSearch) {
  if (noteId === undefined && around !== undefined) {
    const [vault, links] = await Promise.all([getVault(base), getLinks(base)]);
    return { vault, note: undefined, missing: false, graph: { around, links } };
  }
  if (noteId === undefined) {
    return { vault: await getVault(base), note: undefined, missing: false, graph: undefined };
  }
  const [vault, note] = await Promise.all([getVault(base), getNote(base, noteId)]);
  return { vault, note, missing: note === undefined, graph: undefined };
}
