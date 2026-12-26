import { z } from "zod";
import { personSchema } from "./people.js";
import { shareLevelSchema, vaultHomeSchema } from "./vault.js";

export const NOTE_COMMENT_MAX = 10_000;

// What is shared: a note, a folder with everything in it, or the whole vault when both are left out.
export const shareTargetSchema = z
  .object({ noteId: z.uuid().optional(), folderId: z.uuid().optional() })
  .refine(({ noteId, folderId }) => !noteId || !folderId, "Pick a note or a folder");

export const shareSchema = z.object({
  id: z.string(),
  level: shareLevelSchema,
  // One of the two.
  person: personSchema.nullable(),
  team: z.object({ id: z.string(), name: z.string() }).nullable(),
  // The folder or vault it comes from; null when this itself is shared.
  via: z.string().nullable(),
});

export const addSharesSchema = z
  .object({
    target: shareTargetSchema,
    personIds: z.array(z.uuid()).max(100).default([]),
    teamIds: z.array(z.uuid()).max(100).default([]),
    level: shareLevelSchema,
  })
  .refine(({ personIds, teamIds }) => personIds.length + teamIds.length > 0, "Pick someone");

export const changeShareSchema = z.object({ level: shareLevelSchema });

// What someone sees of a vault that isn't theirs.
export const sharedVaultSchema = z.object({
  id: z.string(),
  home: vaultHomeSchema,
  // The whole vault, or only these.
  whole: z.boolean(),
  items: z.array(z.object({ kind: z.enum(["folder", "note"]), id: z.string(), name: z.string() })),
});

// Where on the canvas of a note a comment is.
export const commentSpotSchema = z.object({
  x: z.number(),
  y: z.number(),
  // What it is on and where that was then, so the comment goes along when it moves.
  item: z.object({ id: z.string().min(1).max(100), x: z.number(), y: z.number() }).nullable(),
});

export const noteCommentSchema = z.object({
  id: z.string(),
  // Null when the account is gone.
  author: personSchema.nullable(),
  // Markdown.
  text: z.string(),
  createdAt: z.iso.datetime(),
  editedAt: z.iso.datetime().nullable(),
  // Null for one under the text of the note.
  spot: commentSpotSchema.nullable(),
  // The comment on the canvas that this answers.
  replyToId: z.string().nullable(),
  resolved: z.boolean(),
  // What you can do with it yourself.
  canEdit: z.boolean(),
  canDelete: z.boolean(),
});

const writeNoteCommentSchema = z.object({
  text: z.string().trim().min(1, "Write something").max(NOTE_COMMENT_MAX),
});

export const addNoteCommentSchema = writeNoteCommentSchema
  .extend({ spot: commentSpotSchema.optional(), replyToId: z.uuid().optional() })
  .refine(({ spot, replyToId }) => !spot || !replyToId, "A reply has no place of its own");

export const changeNoteCommentSchema = writeNoteCommentSchema
  .extend({ resolved: z.boolean(), spot: commentSpotSchema })
  .partial()
  .refine(
    ({ text, resolved, spot }) =>
      text !== undefined || resolved !== undefined || spot !== undefined,
    "Change something",
  );

export type ShareTarget = z.infer<typeof shareTargetSchema>;
export type Share = z.infer<typeof shareSchema>;
export type AddSharesInput = z.infer<typeof addSharesSchema>;
export type SharedVault = z.infer<typeof sharedVaultSchema>;
export type CommentSpot = z.infer<typeof commentSpotSchema>;
export type NoteComment = z.infer<typeof noteCommentSchema>;
export type AddNoteCommentInput = z.infer<typeof addNoteCommentSchema>;
export type ChangeNoteCommentInput = z.infer<typeof changeNoteCommentSchema>;
