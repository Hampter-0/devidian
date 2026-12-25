import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { storedFile } from "./attachment.js";
import { user } from "./auth.js";
import { id } from "./columns.js";
import { project } from "./project.js";
import { task } from "./task.js";
import { team } from "./team.js";

// Where people talk: the channel of a project or team, or a few people among themselves.
export const chatRoom = pgTable(
  "chat_room",
  {
    id: id(),
    projectId: uuid()
      .unique()
      .references(() => project.id, { onDelete: "cascade" }),
    teamId: uuid()
      .unique()
      .references(() => team.id, { onDelete: "cascade" }),
    // The ids of the people in it, in order, so the same people always get the same room.
    directKey: text().unique(),
    createdById: uuid().references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      "chat_room_one_place",
      sql`num_nonnulls(${table.projectId}, ${table.teamId}, ${table.directKey}) = 1`,
    ),
  ],
);

// What someone did with a room. Among a few people it also says who they are; who can see a
// channel follows from its project or team.
export const chatSeat = pgTable(
  "chat_seat",
  {
    roomId: uuid()
      .notNull()
      .references(() => chatRoom.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    readAt: timestamp({ withTimezone: true }),
    muted: boolean().notNull().default(false),
  },
  (table) => [primaryKey({ columns: [table.roomId, table.userId] }), index().on(table.userId)],
);

export const chatMessage = pgTable(
  "chat_message",
  {
    id: id(),
    roomId: uuid()
      .notNull()
      .references(() => chatRoom.id, { onDelete: "cascade" }),
    authorId: uuid().references(() => user.id, { onDelete: "set null" }),
    // Markdown.
    text: text().notNull().default(""),
    // The message a reply is under.
    parentId: uuid().references((): AnyPgColumn => chatMessage.id, { onDelete: "cascade" }),
    // The task made from it.
    taskId: uuid().references(() => task.id, { onDelete: "set null" }),
    // No finer than a date in the browser, so "read up to here" compares exactly.
    createdAt: timestamp({ withTimezone: true, precision: 3 }).notNull().defaultNow(),
    editedAt: timestamp({ withTimezone: true }),
    // The row stays, as replies can be under it.
    deletedAt: timestamp({ withTimezone: true }),
  },
  (table) => [
    index().on(table.roomId, table.createdAt),
    index().on(table.parentId, table.createdAt),
    index().on(table.taskId),
  ],
);

export const chatReaction = pgTable(
  "chat_reaction",
  {
    messageId: uuid()
      .notNull()
      .references(() => chatMessage.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    emoji: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.messageId, table.userId, table.emoji] })],
);

export const chatFile = pgTable(
  "chat_file",
  {
    id: id(),
    roomId: uuid()
      .notNull()
      .references(() => chatRoom.id, { onDelete: "cascade" }),
    fileId: uuid()
      .notNull()
      .references(() => storedFile.id),
    // Empty until the message it goes with is sent.
    messageId: uuid().references(() => chatMessage.id, { onDelete: "cascade" }),
    authorId: uuid().references(() => user.id, { onDelete: "set null" }),
    name: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index().on(table.roomId), index().on(table.messageId), index().on(table.fileId)],
);
