import { z } from "zod";
import { personSchema } from "./people.js";

export const FILE_NAME_MAX = 255;
export const COMMENT_FILES_MAX = 20;

// Matches the attachment_place enum in the database. A draft waits for the comment it goes with;
// an inline one is an image inside a text and isn't in the list of files.
export const ATTACHMENT_PLACES = ["task", "inline", "draft"] as const;
export const attachmentPlaceSchema = z.enum(ATTACHMENT_PLACES);

export const attachmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  size: z.number().int(),
  place: attachmentPlaceSchema,
  // The comment it is in, or the line that says it was added.
  storyId: z.string().nullable(),
  author: personSchema.nullable(),
  createdAt: z.iso.datetime(),
});

export const uploadNameSchema = z.object({
  name: z
    .string()
    .transform((name) => name.replace(/\p{Cc}/gu, "").trim())
    .pipe(z.string().min(1).max(FILE_NAME_MAX)),
});

export const uploadQuerySchema = uploadNameSchema.extend({
  place: attachmentPlaceSchema.default("task"),
});

// What a card on the board shows on top: what its board says, the newest image, none, or the image
// with this id.
export const CARD_IMAGE_MODES = ["board", "latest", "hidden"] as const;
export const cardImageSchema = z.union([z.enum(CARD_IMAGE_MODES), z.uuid()]);

export type Attachment = z.infer<typeof attachmentSchema>;
export type AttachmentPlace = z.infer<typeof attachmentPlaceSchema>;
export type UploadQuery = z.infer<typeof uploadQuerySchema>;

export function attachmentPath(id: string) {
  return `/api/attachments/${id}/file`;
}

const PATH = /\/api\/attachments\/([0-9a-f-]{36})\/file/g;

// The images a text shows, by id.
export function attachmentIdsIn(text: string) {
  return [...new Set([...text.matchAll(PATH)].flatMap((match) => match[1] ?? []))];
}

const IN_TEXT = /!\[([^\]\n]*)\]\(\/api\/attachments\/([0-9a-f-]{36})\/file\)/g;

// The files a text shows, in order.
export function filesIn(text: string) {
  const names = new Map<string, string>();
  for (const [, name = "", id = ""] of text.matchAll(IN_TEXT)) {
    names.set(id, name);
  }
  return [...names].map(([id, name]) => ({ id, name }));
}

export function withAttachmentIds(text: string, ids: Map<string, string>) {
  return text.replace(PATH, (path, id: string) => attachmentPath(ids.get(id) ?? id));
}
