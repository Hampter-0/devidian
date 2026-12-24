import { z } from "zod";
import { taskLinkSchema } from "./tasks.js";
import { vaultHomeSchema } from "./vault.js";

export const SEARCH_MAX = 200;
const WORDS_MAX = 8;

export const searchQuerySchema = z.object({ q: z.string().trim().min(1).max(SEARCH_MAX) });

const foundNoteSchema = z.object({ id: z.string(), vaultId: z.string(), title: z.string() });

export const searchResultsSchema = z.object({
  archivedProjects: z.array(z.object({ key: z.string(), name: z.string(), color: z.string() })),
  // The excerpt is empty when the name has all of the words.
  tasks: z.array(taskLinkSchema.extend({ excerpt: z.string() })),
  notes: z.array(foundNoteSchema.extend({ home: vaultHomeSchema, excerpt: z.string() })),
  // Each is on a task or in a note.
  files: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      size: z.number().int(),
      createdAt: z.iso.datetime(),
      task: taskLinkSchema.nullable(),
      note: foundNoteSchema.nullable(),
    }),
  ),
});

export type SearchResults = z.infer<typeof searchResultsSchema>;
export type FoundTask = SearchResults["tasks"][number];
export type FoundNote = SearchResults["notes"][number];
export type FoundFile = SearchResults["files"][number];

export function searchWords(query: string) {
  return [...new Set(query.toLowerCase().split(/\s+/).filter(Boolean))].slice(0, WORDS_MAX);
}

export function hasWords(text: string, words: string[]) {
  const lower = text.toLowerCase();
  return words.every((word) => lower.includes(word));
}
