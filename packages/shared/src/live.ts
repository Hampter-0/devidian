import { z } from "zod";

const UUID = "[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}";

// What a page can watch: something of everyone, or one project, poker table, sticky board, note or chat.
export const livePlaceSchema = z
  .string()
  .regex(
    new RegExp(
      `^(workspace|tasks|vaults|(project|poker):[A-Z][A-Z0-9]*|(board|sticky):[A-Z][A-Z0-9]*:${UUID}|(note|canvas|chat):${UUID})$`,
    ),
  );

export const LIVE_PLACES_MAX = 20;
// Room for all of a long note at once.
export const LIVE_MESSAGE_MAX = 8 * 1024 * 1024;

// Where someone's pointer is, in the measure of the board; null when it left. On a task it is a
// part of its width and height, as everyone's screen has it somewhere else. Between tasks it
// belongs to the nearest one, and is outside of it.
export const livePointerSchema = z
  .object({
    x: z.number(),
    y: z.number(),
    task: z.uuid().optional(),
    // What of the opened task it is on, such as "priority".
    part: z.string().max(40).optional(),
    // Which one, when the page shows the task more than once.
    copy: z.number().int().nonnegative().optional(),
    // The page it is on, such as "board".
    view: z.string().max(40).optional(),
  })
  .nullable();

export const liveMessageSchema = z.discriminatedUnion("type", [
  // Everything the page watches from now on.
  z.object({ type: z.literal("watch"), places: z.array(livePlaceSchema).max(LIVE_PLACES_MAX) }),
  z.object({ type: z.literal("pointer"), place: livePlaceSchema, pointer: livePointerSchema }),
  // Which note on a board, or thread in a chat, they are typing in; null when they stopped.
  z.object({ type: z.literal("typing"), place: livePlaceSchema, on: z.uuid().nullable() }),
  // To write in a text together. Texts with the same origin can be put together; `update` is
  // what this page has of it already.
  z.object({
    type: z.literal("join"),
    place: livePlaceSchema,
    origin: z.uuid().nullable(),
    update: z.base64().nullable(),
  }),
  z.object({ type: z.literal("leave"), place: livePlaceSchema }),
  z.object({ type: z.literal("write"), place: livePlaceSchema, update: z.base64() }),
  // Where someone's cursor is in the text.
  z.object({ type: z.literal("caret"), place: livePlaceSchema, update: z.base64() }),
]);

// What an assistant is busy with: a task of the project, a note, or a board.
export const assistantWorkSchema = z.union([
  z.object({ task: z.number() }),
  z.object({
    note: z.string(),
    // Which side of it, once it changed something.
    view: z.enum(["note", "canvas"]).optional(),
    // What it drew last.
    drawing: z.string().optional(),
  }),
  // A board, and the sticky note it added or changed last.
  z.object({ board: z.string(), sticky: z.string().optional() }),
]);

export const liveVisitorSchema = z.object({
  // Of the page they have open; someone can have several.
  id: z.string(),
  person: z.object({ id: z.string(), name: z.string(), image: z.string().nullable() }),
  // The note on this board they are typing in.
  typing: z.string().optional(),
  // For an AI assistant that works here with the token of this person.
  assistant: z.object({ name: z.string(), logo: z.string().nullable() }).optional(),
  // Where it works, as it doesn't move a pointer around.
  at: livePointerSchema.optional(),
  work: assistantWorkSchema.optional(),
});

export const liveEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("ready"), id: z.string() }),

  z.object({ type: z.literal("changed"), place: z.string(), taskIds: z.array(z.string()) }),
  z.object({ type: z.literal("inbox") }),
  // Something was said or changed in a chat you are in.
  z.object({ type: z.literal("chat"), roomId: z.string() }),
  z.object({
    type: z.literal("visitors"),
    place: z.string(),
    visitors: z.array(liveVisitorSchema),
  }),
  z.object({
    type: z.literal("pointer"),
    place: z.string(),
    id: z.string(),
    pointer: livePointerSchema,
  }),
  // Without an update nobody has the text open yet, so this page puts the saved one in. Without
  // an origin it can't, and waits for someone who may write.
  z.object({
    type: z.literal("joined"),
    place: z.string(),
    origin: z.string().nullable(),
    update: z.string().nullable(),
  }),
  z.object({ type: z.literal("write"), place: z.string(), update: z.string() }),
  z.object({ type: z.literal("caret"), place: z.string(), update: z.string() }),
]);

// Sent along with a change, so the page that made it isn't told about it.
export const LIVE_HEADER = "x-live-id";

export type LiveMessage = z.infer<typeof liveMessageSchema>;
export type LiveEvent = z.infer<typeof liveEventSchema>;
export type LivePointer = z.infer<typeof livePointerSchema>;
export type AssistantWork = z.infer<typeof assistantWorkSchema>;
export type LiveVisitor = z.infer<typeof liveVisitorSchema>;
