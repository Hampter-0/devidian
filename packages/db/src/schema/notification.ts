import {
  boolean,
  date,
  index,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { chatMessage, chatRoom } from "./chat.js";
import { id } from "./columns.js";
import { meeting } from "./meeting.js";
import { poll } from "./poll.js";
import { sprint } from "./sprint.js";
import { taskStory } from "./task-links.js";
import { task } from "./task.js";
import { noteComment } from "./vault-sharing.js";
import { note, vault, vaultFolder } from "./vault.js";

// Matches notificationKindSchema in @devidian/shared.
export const notificationKind = pgEnum("notification_kind", [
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
]);

// What someone finds in their inbox.
export const notification = pgTable(
  "notification",
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: notificationKind().notNull(),
    // Empty for something in a vault, and for the daily list, which names several tasks.
    taskId: uuid().references(() => task.id, { onDelete: "cascade" }),
    actorId: uuid().references(() => user.id, { onDelete: "set null" }),
    // The comment it is about.
    storyId: uuid().references(() => taskStory.id, { onDelete: "cascade" }),
    // For what happens in a vault instead of a task: always the vault, and the note or folder.
    vaultId: uuid().references(() => vault.id, { onDelete: "cascade" }),
    folderId: uuid().references(() => vaultFolder.id, { onDelete: "cascade" }),
    noteId: uuid().references(() => note.id, { onDelete: "cascade" }),
    noteCommentId: uuid().references(() => noteComment.id, { onDelete: "cascade" }),
    // The sprint that is about to end.
    sprintId: uuid().references(() => sprint.id, { onDelete: "cascade" }),
    // The meeting someone is invited to, or that changed or is off.
    meetingId: uuid().references(() => meeting.id, { onDelete: "cascade" }),
    // The room and message of the chat.
    chatRoomId: uuid().references(() => chatRoom.id, { onDelete: "cascade" }),
    chatMessageId: uuid().references(() => chatMessage.id, { onDelete: "cascade" }),
    // The decision to make in a project.
    pollId: uuid().references(() => poll.id, { onDelete: "cascade" }),
    // The new due date, the changed field or what was shared.
    text: text().notNull().default(""),
    // Only for the daily list: its day and the tasks that were due.
    day: date({ mode: "string" }),
    dayTaskIds: uuid().array(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    readAt: timestamp({ withTimezone: true }),
    archivedAt: timestamp({ withTimezone: true }),
    bookmarked: boolean().notNull().default(false),
    // Off for who only wants it by email; the row is there to write that email from.
    inApp: boolean().notNull().default(true),
    // When it goes out by email; empty when it has been sent or never will be.
    emailAt: timestamp({ withTimezone: true }),
    emailTries: smallint().notNull().default(0),
    // The same for push.
    pushAt: timestamp({ withTimezone: true }),
    pushTries: smallint().notNull().default(0),
  },
  (table) => [
    index().on(table.userId, table.createdAt),
    index().on(table.taskId),
    index().on(table.sprintId),
    index().on(table.meetingId),
    index().on(table.vaultId),
    index().on(table.noteId),
    index().on(table.chatRoomId),
    index().on(table.pollId),
    index().on(table.emailAt),
    index().on(table.pushAt),
    // One daily list a day, also when two servers make it at once.
    unique().on(table.userId, table.day),
  ],
);
