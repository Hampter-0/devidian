import type { Note } from "@devidian/shared";
import { z } from "zod";

export const NOTE_VIEWS = ["note", "both", "canvas"] as const;
export const noteViewSchema = z.enum(NOTE_VIEWS);

export type NoteView = z.infer<typeof noteViewSchema>;

// What an embed calls the canvas of a note, where the name of a heading goes: ![[Note#^canvas]].
export const CANVAS_PART = "^canvas";

// The words of a name as an embed can hold them.
export const figureName = (name: string) => name.replace(/[[\]|#\\`/\s]+/g, " ").trim();

// One figure of it: ![[Note#^canvas/Figure 1]].
export const figurePart = (name: string) => `${CANVAS_PART}/${figureName(name)}`;

// Which part of the canvas an embed wants: all of it, or the figure by this name.
export function canvasPart(heading: string) {
  if (heading === CANVAS_PART) {
    return { figure: undefined };
  }
  if (heading.startsWith(`${CANVAS_PART}/`)) {
    return { figure: heading.slice(CANVAS_PART.length + 1) };
  }
  return undefined;
}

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
