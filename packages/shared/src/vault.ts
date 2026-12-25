import { z } from "zod";
import { canvasSchema } from "./canvas.js";
import { knownPropertySchema, notePropertiesSchema } from "./note-properties.js";
import { templateUseSchema, vaultSettingsSchema } from "./note-templates.js";
import { personSchema } from "./people.js";

export const NOTE_TITLE_MAX = 200;
export const NOTE_CONTENT_MAX = 500_000;

// From the least to the most.
export const SHARE_LEVELS = ["viewer", "commenter", "editor"] as const;
export const shareLevelSchema = z.enum(SHARE_LEVELS);

export function allows(level: ShareLevel | null | undefined, needed: ShareLevel) {
  if (!level) {
    return false;
  }
  return SHARE_LEVELS.indexOf(level) >= SHARE_LEVELS.indexOf(needed);
}

// Whose vault it is.
export const vaultHomeSchema = z.object({
  kind: z.enum(["own", "company", "project", "team"]),
  // The id of the person or team, or the key of the project.
  id: z.string().nullable(),
  name: z.string(),
});

export const folderSchema = z.object({
  id: z.string(),
  name: z.string(),
  // Null at the top of the vault.
  parentId: z.string().nullable(),
  level: shareLevelSchema,
});

export const noteEntrySchema = z.object({
  id: z.string(),
  title: z.string(),
  folderId: z.string().nullable(),
  level: shareLevelSchema,
});

export const vaultSchema = z.object({
  id: z.string(),
  home: vaultHomeSchema,
  // Whether you belong to it, instead of seeing what is shared with you.
  full: z.boolean(),
  // What you can do at the top; null when only parts are shared with you.
  level: shareLevelSchema.nullable(),
  folders: z.array(folderSchema),
  notes: z.array(noteEntrySchema.extend({ tags: z.array(z.string()) })),
  // What the properties of these notes are called.
  properties: z.array(knownPropertySchema),
  // Null when only parts are shared with you.
  settings: vaultSettingsSchema.nullable(),
});

export const noteSchema = noteEntrySchema.extend({
  // Markdown.
  content: z.string(),
  properties: notePropertiesSchema,
  // Goes up when the content changes, so nobody overwrites what they haven't seen.
  version: z.number().int(),
  // Null when nothing was drawn yet.
  canvas: canvasSchema.nullable(),
  // Like the one of the text, which goes up on its own.
  canvasVersion: z.number().int(),
  updatedAt: z.iso.datetime(),
  updatedBy: personSchema.nullable(),
});

// A note and the words around what it was found by.
export const noteMatchSchema = z.object({
  id: z.string(),
  title: z.string(),
  excerpt: z.string(),
});

export const openNoteSchema = noteSchema.extend({
  // The notes that link to it.
  backlinks: z.array(noteMatchSchema),
});

// The links between the notes of a vault, each once.
export const vaultLinksSchema = z.array(
  z.object({
    from: z.string(),
    // A title, as the note it names doesn't have to be there.
    to: z.string(),
  }),
);

// These would break a [[link]] to the note.
const LINK_CHARACTERS = /[[\]|#\\`\n]/;

export const noteTitleSchema = z
  .string()
  .trim()
  .min(1, "Give the note a name")
  .max(NOTE_TITLE_MAX, `Keep it under ${String(NOTE_TITLE_MAX)} characters`)
  .refine((title) => !LINK_CHARACTERS.test(title), "A name can't have [ ] | # \\ or ` in it");

// Makes a title of any text.
export function noteTitleFrom(text: string) {
  const title = text.replace(new RegExp(LINK_CHARACTERS, "g"), " ").replace(/\s+/g, " ");
  return title.trim().slice(0, NOTE_TITLE_MAX).trim() || "Untitled";
}

const folderName = z.string().trim().min(1).max(NOTE_TITLE_MAX);
const place = z.uuid().nullable();

// Without a title it becomes "Untitled", with a number when there is one.
export const createNoteSchema = z.object({
  title: noteTitleSchema.optional(),
  folderId: place.default(null),
  template: templateUseSchema.optional(),
});

export const updateNoteSchema = z.object({
  title: noteTitleSchema.optional(),
  folderId: place.optional(),
});

export const saveNoteSchema = z.object({
  content: z.string().max(NOTE_CONTENT_MAX),
  // The version it was written on.
  version: z.number().int(),
});

export const createFolderSchema = z.object({ name: folderName, parentId: place.default(null) });
export const updateFolderSchema = z.object({ name: folderName, parentId: place }).partial();
export const searchNotesSchema = z.object({ q: z.string().trim().min(1).max(200) });

export type ShareLevel = z.infer<typeof shareLevelSchema>;
export type VaultHome = z.infer<typeof vaultHomeSchema>;
export type Folder = z.infer<typeof folderSchema>;
export type NoteEntry = z.infer<typeof noteEntrySchema>;
export type Vault = z.infer<typeof vaultSchema>;
export type Note = z.infer<typeof noteSchema>;
export type NoteMatch = z.infer<typeof noteMatchSchema>;
export type VaultLinks = z.infer<typeof vaultLinksSchema>;
export type OpenNote = z.infer<typeof openNoteSchema>;
export type CreateNoteInput = z.infer<typeof createNoteSchema>;
export type UpdateNoteInput = z.infer<typeof updateNoteSchema>;
export type SaveNoteInput = z.infer<typeof saveNoteSchema>;
export type CreateFolderInput = z.infer<typeof createFolderSchema>;
export type UpdateFolderInput = z.infer<typeof updateFolderSchema>;
