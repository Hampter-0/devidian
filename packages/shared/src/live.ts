import { z } from "zod";

const UUID = "[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}";

// What a page can watch: something of everyone, or one project, poker table, sticky board or note.
export const livePlaceSchema = z
  .string()
  .regex(
    new RegExp(
      `^(workspace|tasks|(project|poker):[A-Z][A-Z0-9]*|board:[A-Z][A-Z0-9]*:${UUID}|note:${UUID})$`,
    ),
  );

export const LIVE_PLACES_MAX = 20;
export const LIVE_MESSAGE_MAX = 4096;

// Where someone's pointer is, in the measure of the board; null when it left.
export const livePointerSchema = z.object({ x: z.number(), y: z.number() }).nullable();

export const liveMessageSchema = z.discriminatedUnion("type", [
  // Everything the page watches from now on.
  z.object({ type: z.literal("watch"), places: z.array(livePlaceSchema).max(LIVE_PLACES_MAX) }),
  z.object({ type: z.literal("pointer"), place: livePlaceSchema, pointer: livePointerSchema }),
]);

export const liveVisitorSchema = z.object({
  // Of the page they have open; someone can have several.
  id: z.string(),
  person: z.object({ id: z.string(), name: z.string(), image: z.string().nullable() }),
});

export const liveEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("ready"), id: z.string() }),

  z.object({ type: z.literal("changed"), place: z.string(), taskIds: z.array(z.string()) }),
  z.object({ type: z.literal("inbox") }),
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
]);

// Sent along with a change, so the page that made it isn't told about it.
export const LIVE_HEADER = "x-live-id";

export type LiveMessage = z.infer<typeof liveMessageSchema>;
export type LiveEvent = z.infer<typeof liveEventSchema>;
export type LivePointer = z.infer<typeof livePointerSchema>;
export type LiveVisitor = z.infer<typeof liveVisitorSchema>;
