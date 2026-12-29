import type { Note, SaveNoteInput } from "@devidian/shared";
import { z } from "zod";
import { ToolProblem } from "./tool-problem.js";

export const textChanges = {
  append: z.string().optional().describe("Markdown to add at the end"),
  replace: z
    .strictObject({ find: z.string().min(1), with: z.string() })
    .optional()
    .describe("A piece that is in the note exactly once, and what comes in its place"),
  content: z.string().optional().describe("The whole new text; also give the version"),
  version: z.number().int().optional().describe("The version get_note gave, with content"),
};

type TextChanges = z.infer<z.ZodObject<typeof textChanges>>;

function replaced(content: string, { find, with: text }: NonNullable<TextChanges["replace"]>) {
  const [before, after, ...more] = content.split(find);
  if (before === undefined || after === undefined) {
    throw new ToolProblem("That piece isn't in the note. Open the note to see its text.");
  }
  if (more.length > 0) {
    throw new ToolProblem("That piece is in the note more than once. Take a longer piece.");
  }
  return `${before}${text}${after}`;
}

function appended(content: string, text: string) {
  if (content.trim() === "") {
    return text;
  }
  return `${content.trimEnd()}\n\n${text}`;
}

// The new text of a note; undefined when it stays the same.
export function changedText(
  note: Pick<Note, "content" | "version">,
  { append, replace, content, version }: TextChanges,
): SaveNoteInput | undefined {
  const ways = [append, replace, content].filter((way) => way !== undefined);
  if (ways.length > 1) {
    throw new ToolProblem("Use only one of append, replace and content.");
  }
  if (content !== undefined) {
    if (version === undefined) {
      throw new ToolProblem("Give the version from get_note, so nobody's changes get lost.");
    }
    return { content, version };
  }
  if (replace) {
    return { content: replaced(note.content, replace), version: note.version };
  }
  if (append !== undefined) {
    return { content: appended(note.content, append), version: note.version };
  }
  return undefined;
}
