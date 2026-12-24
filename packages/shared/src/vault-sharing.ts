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

export const noteCommentSchema = z.object({
  id: z.string(),
  // Null when the account is gone.
  author: personSchema.nullable(),
  // Markdown.
  text: z.string(),
  createdAt: z.iso.datetime(),
  editedAt: z.iso.datetime().nullable(),
  // What you can do with it yourself.
  canEdit: z.boolean(),
  canDelete: z.boolean(),
});

export const writeNoteCommentSchema = z.object({
  text: z.string().trim().min(1, "Write something").max(NOTE_COMMENT_MAX),
});

export type ShareTarget = z.infer<typeof shareTargetSchema>;
export type Share = z.infer<typeof shareSchema>;
export type AddSharesInput = z.infer<typeof addSharesSchema>;
export type SharedVault = z.infer<typeof sharedVaultSchema>;
export type NoteComment = z.infer<typeof noteCommentSchema>;
