import { z } from "zod";
import { personSchema } from "./people.js";
import { projectColorSchema } from "./projects.js";
import { TASK_TITLE_MAX } from "./tasks.js";

export const STICKY_SIZE = 180;
export const STICKY_TEXT_MAX = 2000;
export const STICKY_NAME_MAX = 100;
export const STICKY_COLORS_MAX = 10;

export const stickyColorSchema = z.object({
  id: z.string().min(1).max(40),
  color: projectColorSchema,
  // What the colour stands for in this project, such as "Idea".
  name: z.string().trim().max(40),
});

export const stickyColorsSchema = z
  .array(stickyColorSchema)
  .min(1)
  .max(STICKY_COLORS_MAX)
  .refine((colors) => new Set(colors.map(({ id }) => id)).size === colors.length, "Use an id once");

export const DEFAULT_STICKY_COLORS = [
  { id: "yellow", color: "#ffe27a", name: "" },
  { id: "pink", color: "#ffa8c5", name: "" },
  { id: "blue", color: "#9bd5ff", name: "" },
  { id: "green", color: "#b8e986", name: "" },
  { id: "orange", color: "#ffc078", name: "" },
  { id: "purple", color: "#d0b8ff", name: "" },
];

export const stickyLayoutSchema = z.enum(["blank", "retro", "planning"]);

const boardName = z.string().trim().min(1, "Give the board a name").max(STICKY_NAME_MAX);

export const stickyBoardInfoSchema = z.object({
  id: z.string(),
  name: z.string(),
  layout: stickyLayoutSchema,
  // Notes in a handwritten letter.
  handwriting: z.boolean(),
  noteCount: z.number(),
  // Of the last thing that changed on it.
  updatedAt: z.iso.datetime(),
});

export const stickyBoardsSchema = z.object({
  boards: z.array(stickyBoardInfoSchema),
  colors: z.array(stickyColorSchema),
});

export const createStickyBoardSchema = z.object({ name: boardName, layout: stickyLayoutSchema });
export const updateStickyBoardSchema = z
  .object({ name: boardName, handwriting: z.boolean() })
  .partial();

const coordinate = z.number().min(-1_000_000).max(1_000_000);
const sectionFields = {
  name: z.string().trim().max(STICKY_NAME_MAX),
  x: coordinate,
  y: coordinate,
  width: z.number().min(STICKY_SIZE).max(20_000),
  height: z.number().min(STICKY_SIZE).max(20_000),
};
const noteFields = {
  text: z.string().max(STICKY_TEXT_MAX),
  color: z.string().max(40),
  x: coordinate,
  y: coordinate,
  // Higher lies on top.
  z: z.number().int().min(0).max(2_000_000_000),
};

export const stickySectionSchema = z.object({
  id: z.string(),
  ...sectionFields,
  // Its notes are meant to become tasks, as in a retro.
  actions: z.boolean(),
});

export const stickyTaskSchema = z.object({
  projectKey: z.string(),
  number: z.number(),
  title: z.string(),
  completed: z.boolean(),
});

export const stickyNoteSchema = z.object({
  id: z.string(),
  ...noteFields,
  author: personSchema.nullable(),
  task: stickyTaskSchema.nullable(),
});

export const stickyBoardSchema = stickyBoardInfoSchema.extend({
  sections: z.array(stickySectionSchema),
  notes: z.array(stickyNoteSchema),
  colors: z.array(stickyColorSchema),
});

// Only what changed, so two people can change the same note. An id that isn't there yet makes a
// new one; what was removed can come back for a day.
const change = { id: z.uuid(), removed: z.boolean().optional() };
export const stickyNoteChangeSchema = z.object({
  ...change,
  ...z.object(noteFields).partial().shape,
});
export const stickySectionChangeSchema = z.object({
  ...change,
  ...z.object(sectionFields).partial().shape,
});
export const changeStickyBoardSchema = z.object({
  notes: z.array(stickyNoteChangeSchema).max(1000).default([]),
  sections: z.array(stickySectionChangeSchema).max(100).default([]),
});

export const makeStickyTasksSchema = z.object({
  noteIds: z.array(z.uuid()).min(1).max(100),
  // Null is the backlog.
  sprintId: z.uuid().nullable(),
});

// A note is in the section its middle lies on.
export function isInSection(
  { x, y }: { x: number; y: number },
  section: Pick<StickySection, "x" | "y" | "width" | "height">,
) {
  const middle = { x: x + STICKY_SIZE / 2, y: y + STICKY_SIZE / 2 };
  return (
    middle.x >= section.x &&
    middle.x <= section.x + section.width &&
    middle.y >= section.y &&
    middle.y <= section.y + section.height
  );
}

// Where a task came from.
export const taskStickySchema = z.object({
  projectKey: z.string(),
  boardId: z.string(),
  boardName: z.string(),
  noteId: z.string(),
});

// The first line is the name of the task and the rest its description.
export function taskFromSticky(text: string) {
  const [first = "", ...rest] = text.trim().split("\n");
  const name = first.trim();
  // Every line a paragraph, as a single new line means nothing in a description.
  let description = rest
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n\n");
  if (name.length > TASK_TITLE_MAX) {
    description = text.trim();
  }
  return { title: name.slice(0, TASK_TITLE_MAX), description };
}

export type StickyColor = z.infer<typeof stickyColorSchema>;
export type StickyLayout = z.infer<typeof stickyLayoutSchema>;
export type StickyBoardInfo = z.infer<typeof stickyBoardInfoSchema>;
export type StickyBoards = z.infer<typeof stickyBoardsSchema>;
export type StickySection = z.infer<typeof stickySectionSchema>;
export type StickyNote = z.infer<typeof stickyNoteSchema>;
export type StickyBoard = z.infer<typeof stickyBoardSchema>;
export type StickyNoteChange = z.infer<typeof stickyNoteChangeSchema>;
export type StickySectionChange = z.infer<typeof stickySectionChangeSchema>;
export type CreateStickyBoardInput = z.infer<typeof createStickyBoardSchema>;
export type UpdateStickyBoardInput = z.infer<typeof updateStickyBoardSchema>;
export type ChangeStickyBoardInput = z.infer<typeof changeStickyBoardSchema>;
export type MakeStickyTasksInput = z.infer<typeof makeStickyTasksSchema>;
export type TaskSticky = z.infer<typeof taskStickySchema>;
