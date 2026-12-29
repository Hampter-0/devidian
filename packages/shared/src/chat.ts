import { z } from "zod";
import { COMMENT_FILES_MAX, FILE_NAME_MAX } from "./attachments.js";
import { personSchema } from "./people.js";
import { createPollSchema, pollSchema } from "./polls.js";
import { reactionSchema } from "./task-extras.js";
import { TASK_TITLE_MAX, taskLinkSchema } from "./tasks.js";

export const CHAT_MESSAGE_MAX = 10_000;
// Besides yourself.
export const CHAT_PEOPLE_MAX = 9;
export const CHAT_PAGE = 50;
export const CHAT_PAGE_MAX = 500;

export const chatRoomKindSchema = z.enum(["project", "team", "direct"]);

export const chatRoomSchema = z.object({
  id: z.string(),
  kind: chatRoomKindSchema,
  // Of the project, the team, or the other people in it.
  name: z.string(),
  // Null when it isn't of a project.
  project: z.object({ key: z.string(), color: z.string() }).nullable(),
  // Everyone who can read along.
  people: z.array(personSchema),
  muted: z.boolean(),
  // Up to when you read it.
  readAt: z.iso.datetime(),
  // How many messages others wrote since.
  unread: z.number().int(),
  lastMessageAt: z.iso.datetime().nullable(),
});

export const chatRoomsSchema = z.array(chatRoomSchema);

const chatFileSchema = z.object({
  id: z.string(),
  name: z.string().max(FILE_NAME_MAX),
  size: z.number().int(),
  createdAt: z.iso.datetime(),
});

export const chatMessageSchema = z.object({
  id: z.string(),
  roomId: z.string(),
  // Null when the account is gone.
  author: personSchema.nullable(),
  text: z.string(),
  createdAt: z.iso.datetime(),
  editedAt: z.iso.datetime().nullable(),
  // Still there for the replies under it.
  deleted: z.boolean(),
  parentId: z.string().nullable(),
  reactions: z.array(reactionSchema),
  files: z.array(chatFileSchema),
  replies: z.object({
    count: z.number().int(),
    lastAt: z.iso.datetime().nullable(),
    people: z.array(personSchema),
  }),
  // The task made from it, when you can see that one.
  task: taskLinkSchema.nullable(),
  poll: pollSchema.nullable(),
});

export const chatPageSchema = z.object({
  // Oldest first.
  messages: z.array(chatMessageSchema),
  // Whether there is more on either side.
  older: z.boolean(),
  newer: z.boolean(),
});

// Without any of the ids, the newest messages.
export const chatPageQuerySchema = z.object({
  before: z.uuid().optional(),
  after: z.uuid().optional(),
  // This one and what came after it.
  from: z.uuid().optional(),
  around: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(CHAT_PAGE_MAX).default(CHAT_PAGE),
});

const content = {
  text: z.string().trim().max(CHAT_MESSAGE_MAX),
  // Files uploaded for it.
  fileIds: z.array(z.uuid()).max(COMMENT_FILES_MAX).default([]),
};

export const sendMessageSchema = z
  .object({ ...content, parentId: z.uuid().optional(), poll: createPollSchema.optional() })
  .refine(
    ({ text, fileIds, poll }) => text !== "" || fileIds.length > 0 || poll !== undefined,
    "Write something first",
  );
export const editMessageSchema = z.object(content);

export const startChatSchema = z.object({
  userIds: z.array(z.uuid()).min(1, "Choose someone").max(CHAT_PEOPLE_MAX),
});

export const changeSeatSchema = z.object({ muted: z.boolean() });

// Read up to this message, or from this one on not read yet.
export const readChatSchema = z.object({ messageId: z.uuid(), unread: z.boolean().default(false) });

export const messageTaskSchema = z.object({
  projectKey: z.string().min(1),
  title: z.string().trim().min(1, "Give the task a name").max(TASK_TITLE_MAX),
});

export const chatSearchSchema = z.object({ q: z.string().trim().min(1).max(200) });

export type ChatRoomKind = z.infer<typeof chatRoomKindSchema>;
export type ChatRoom = z.infer<typeof chatRoomSchema>;
export type ChatFile = z.infer<typeof chatFileSchema>;
export type ChatMessage = z.infer<typeof chatMessageSchema>;
export type ChatPage = z.infer<typeof chatPageSchema>;
export type ChatPageQuery = z.infer<typeof chatPageQuerySchema>;
export type SendMessageInput = z.input<typeof sendMessageSchema>;
export type EditMessageInput = z.input<typeof editMessageSchema>;
export type MessageTaskInput = z.infer<typeof messageTaskSchema>;
export type ReadChatInput = z.input<typeof readChatSchema>;
