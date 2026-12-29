import { z } from "zod";
import { personSchema } from "./people.js";
import { sprintSchema } from "./sprints.js";
import { taskLinkSchema, timeOfDaySchema } from "./tasks.js";

// Matches the notification_kind enum in the database.
export const NOTIFICATION_KINDS = [
  "assigned",
  "mentioned",
  "commented",
  "added",
  "due",
  "completed",
  "unblocked",
  "field",
  "today",
  "reminder",
  "attached",
  "shared",
  "sprint",
  "meeting",
  "chat",
  "decision",
] as const;
export const notificationKindSchema = z.enum(NOTIFICATION_KINDS);

export const inboxTaskSchema = taskLinkSchema.extend({
  dueDate: z.iso.date().nullable(),
  dueTime: timeOfDaySchema.nullable(),
});

export const inboxVaultItemSchema = z.object({
  vaultId: z.string(),
  kind: z.enum(["note", "folder", "vault"]),
  id: z.string(),
  name: z.string(),
});

export const inboxSprintSchema = sprintSchema
  .pick({ id: true, name: true, endDate: true, state: true })
  .extend({
    projectKey: z.string(),
    projectName: z.string(),
    openTasks: z.number().int(),
  });

export const inboxMeetingSchema = z.object({
  id: z.string(),
  title: z.string(),
  projectKey: z.string(),
  projectName: z.string(),
  cancelled: z.boolean(),
});

export const inboxChatSchema = z.object({
  roomId: z.string(),
  // Of the project, the team, or the people in it.
  name: z.string(),
  direct: z.boolean(),
  messageId: z.string(),
  // The message whose thread it is in.
  threadId: z.string().nullable(),
});

export const inboxDecisionSchema = z.object({
  id: z.string(),
  question: z.string(),
  projectKey: z.string(),
  projectName: z.string(),
});

export const notificationSchema = z.object({
  id: z.string(),
  kind: notificationKindSchema,
  // One of the six; all are null for the daily list.
  task: inboxTaskSchema.nullable(),
  vaultItem: inboxVaultItemSchema.nullable(),
  sprint: inboxSprintSchema.nullable(),
  meeting: inboxMeetingSchema.nullable(),
  chat: inboxChatSchema.nullable(),
  decision: inboxDecisionSchema.nullable(),
  // Who did it; null when nobody did or the account is gone.
  actor: personSchema.nullable(),
  // The comment, the new due date, the field that changed, or what was shared.
  text: z.string(),
  storyId: z.string().nullable(),
  noteCommentId: z.string().nullable(),
  // The day of the daily list, and its tasks.
  day: z.iso.date().nullable(),
  tasks: z.array(inboxTaskSchema),
  createdAt: z.iso.datetime(),
  read: z.boolean(),
  archived: z.boolean(),
  bookmarked: z.boolean(),
});

export const INBOX_VIEWS = ["activity", "bookmarks", "archive", "mentions"] as const;
export const inboxViewSchema = z.enum(INBOX_VIEWS);
export const inboxSortSchema = z.enum(["newest", "relevance"]);

export const INBOX_PAGE = 50;
export const INBOX_MAX = 1000;

export const inboxQuerySchema = z.object({
  view: inboxViewSchema.default("activity"),
  sort: inboxSortSchema.default("newest"),
  unread: z.stringbool().default(false),
  mentions: z.stringbool().default(false),
  assignedToMe: z.stringbool().default(false),
  // Tasks you made for someone else.
  assignedByMe: z.stringbool().default(false),
  from: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(INBOX_MAX).default(INBOX_PAGE),
});

export const inboxPageSchema = z.object({
  items: z.array(notificationSchema),
  // Whether there are older ones than these.
  more: z.boolean(),
});

export const unreadSchema = z.object({
  count: z.number().int(),
  // When the newest notification came, to tell whether there is something to load.
  latest: z.iso.datetime().nullable(),
});

const ids = z.array(z.uuid());

export const changeNotificationsSchema = z.object({
  ids: ids.min(1).max(10_000),
  read: z.boolean().optional(),
  archived: z.boolean().optional(),
  bookmarked: z.boolean().optional(),
});

// What "Archive all" archived, to undo it.
export const archivedAllSchema = z.object({ ids });

export type NotificationKind = z.infer<typeof notificationKindSchema>;
export type InboxNotification = z.infer<typeof notificationSchema>;
export type InboxTask = z.infer<typeof inboxTaskSchema>;
export type InboxMeeting = z.infer<typeof inboxMeetingSchema>;
export type InboxChat = z.infer<typeof inboxChatSchema>;
export type InboxDecision = z.infer<typeof inboxDecisionSchema>;
export type InboxSprint = z.infer<typeof inboxSprintSchema>;
export type InboxVaultItem = z.infer<typeof inboxVaultItemSchema>;
export type InboxView = z.infer<typeof inboxViewSchema>;
export type InboxSort = z.infer<typeof inboxSortSchema>;
export type InboxQuery = z.infer<typeof inboxQuerySchema>;
export type InboxPage = z.infer<typeof inboxPageSchema>;
export type Unread = z.infer<typeof unreadSchema>;
export type ChangeNotificationsInput = z.infer<typeof changeNotificationsSchema>;
export type NotificationChanges = Omit<ChangeNotificationsInput, "ids">;
