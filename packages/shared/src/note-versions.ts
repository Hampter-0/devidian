import { z } from "zod";
import { canvasSchema } from "./canvas.js";
import { personSchema } from "./people.js";

// How a note was before someone went on with it.
export const noteVersionSchema = z.object({
  id: z.string(),
  // When it was changed last, and by whom; null when that account is gone.
  savedAt: z.iso.datetime(),
  author: personSchema.nullable(),
});

export const openNoteVersionSchema = noteVersionSchema.extend({
  // Markdown.
  content: z.string(),
  canvas: canvasSchema.nullable(),
});

export type NoteVersion = z.infer<typeof noteVersionSchema>;
export type OpenNoteVersion = z.infer<typeof openNoteVersionSchema>;
