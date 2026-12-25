import type { Note } from "@devidian/shared";
import { z } from "zod";

export const NOTE_VIEWS = ["note", "both", "canvas"] as const;
export const noteViewSchema = z.enum(NOTE_VIEWS);

export type NoteView = z.infer<typeof noteViewSchema>;

// What an embed calls the canvas of a note, where the name of a heading goes: ![[Note#^canvas]].
export const CANVAS_PART = "^canvas";

export function hasDrawing({ canvas }: Pick<Note, "canvas">) {
  return canvas !== null && canvas.nodes.length > 0;
}

// How a note opens when its address doesn't say it.
export function usualView(note: Note): NoteView {
  if (!hasDrawing(note)) {
    return "note";
  }
  if (note.content.trim() === "") {
    return "canvas";
  }
  return "both";
}
