import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { chatMessage } from "./chat.js";
import { id, timestamps } from "./columns.js";
import { project } from "./project.js";
import { note } from "./vault.js";

// Something to vote on: a decision of a project, or a poll in a chat or note.
export const poll = pgTable(
  "poll",
  {
    id: id(),
    projectId: uuid().references(() => project.id, { onDelete: "cascade" }),
    chatMessageId: uuid()
      .unique()
      .references(() => chatMessage.id, { onDelete: "cascade" }),
    noteId: uuid().references(() => note.id, { onDelete: "cascade" }),
    question: text().notNull(),
    // Markdown.
    description: text().notNull().default(""),
    multiple: boolean().notNull().default(false),
    anonymous: boolean().notNull().default(false),
    // Everyone can add options.
    open: boolean().notNull().default(false),
    authorId: uuid().references(() => user.id, { onDelete: "set null" }),
    closesAt: timestamp({ withTimezone: true }),
    closedAt: timestamp({ withTimezone: true }),
    // What was decided, by whom and why.
    outcomeId: uuid().references((): AnyPgColumn => pollOption.id, { onDelete: "set null" }),
    outcomeReason: text().notNull().default(""),
    outcomeById: uuid().references(() => user.id, { onDelete: "set null" }),
    outcomeAt: timestamp({ withTimezone: true }),
    ...timestamps(),
  },
  (table) => [
    index().on(table.projectId),
    index().on(table.noteId),
    check(
      "poll_one_place",
      sql`num_nonnulls(${table.projectId}, ${table.chatMessageId}, ${table.noteId}) = 1`,
    ),
  ],
);

export const pollOption = pgTable(
  "poll_option",
  {
    id: id(),
    pollId: uuid()
      .notNull()
      .references((): AnyPgColumn => poll.id, { onDelete: "cascade" }),
    text: text().notNull(),
    position: integer().notNull(),
  },
  (table) => [index().on(table.pollId)],
);

export const pollVote = pgTable(
  "poll_vote",
  {
    optionId: uuid()
      .notNull()
      .references(() => pollOption.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.optionId, table.userId] })],
);

// Why to choose an option, or not to.
export const pollArgument = pgTable(
  "poll_argument",
  {
    id: id(),
    optionId: uuid()
      .notNull()
      .references(() => pollOption.id, { onDelete: "cascade" }),
    pro: boolean().notNull(),
    text: text().notNull(),
    authorId: uuid().references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index().on(table.optionId)],
);
