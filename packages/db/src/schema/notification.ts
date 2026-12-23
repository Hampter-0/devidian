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
import { id } from "./columns.js";
import { taskStory } from "./task-links.js";
import { task } from "./task.js";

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
    // Empty for the daily list, which names several tasks.
    taskId: uuid().references(() => task.id, { onDelete: "cascade" }),
    actorId: uuid().references(() => user.id, { onDelete: "set null" }),
    // The comment it is about.
    storyId: uuid().references(() => taskStory.id, { onDelete: "cascade" }),
    // The new due date or the changed field.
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
  },
  (table) => [
    index().on(table.userId, table.createdAt),
    index().on(table.taskId),
    index().on(table.emailAt),
    // One daily list a day, also when two servers make it at once.
    unique().on(table.userId, table.day),
  ],
);
