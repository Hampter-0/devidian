import { bigint, index, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { id } from "./columns.js";
import { taskStory } from "./task-links.js";
import { task } from "./task.js";

// A file on disk, named after its id. Copies of a task share it, and it goes once nothing uses it.
export const storedFile = pgTable("stored_file", {
  id: id(),
  size: bigint({ mode: "number" }).notNull().default(0),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

// Matches attachmentPlaceSchema in @devidian/shared.
export const attachmentPlace = pgEnum("attachment_place", ["task", "inline", "draft"]);

export const taskAttachment = pgTable(
  "task_attachment",
  {
    id: id(),
    taskId: uuid()
      .notNull()
      .references(() => task.id, { onDelete: "cascade" }),
    fileId: uuid()
      .notNull()
      .references(() => storedFile.id),
    // The comment it is in, or the line that says it was added.
    storyId: uuid().references(() => taskStory.id, { onDelete: "cascade" }),
    authorId: uuid().references(() => user.id, { onDelete: "set null" }),
    name: text().notNull(),
    place: attachmentPlace().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index().on(table.taskId), index().on(table.storyId), index().on(table.fileId)],
);
