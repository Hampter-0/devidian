import {
  makeStickyTasksSchema,
  stickyBoardSchema,
  stickyNoteChangeSchema,
  type AssistantWork,
  type LivePointer,
} from "@devidian/shared";
import { z } from "zod";

const BOARD = /\/stickies\/boards(?:\/|$)/;
// On the note, below its first lines.
const ON_NOTE = { x: 90, y: 120 };

const boardSchema = stickyBoardSchema.pick({ id: true, notes: true });
const sentSchema = z.union([
  z.object({ notes: z.array(stickyNoteChangeSchema) }).transform(({ notes }) => notes.at(-1)?.id),
  makeStickyTasksSchema.transform(({ noteIds }) => noteIds.at(-1)),
]);

interface BoardWork {
  board: string;
  at?: LivePointer;
  work: AssistantWork;
}

// The board an assistant is on, and the note it did something with.
export function boardWork(path: string, answer: unknown, sent?: object): BoardWork | undefined {
  const found = BOARD.test(path) && boardSchema.safeParse(answer).data;
  if (!found) {
    return undefined;
  }
  const { id: board, notes } = found;
  const touched = sentSchema.safeParse(sent).data;
  const note = notes.find(({ id }) => id === touched);
  if (!note) {
    return { board, work: { board } };
  }
  const at = { x: note.x + ON_NOTE.x, y: note.y + ON_NOTE.y };
  return { board, at, work: { board, sticky: note.id } };
}
