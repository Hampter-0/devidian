import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { id, timestamps } from "./columns.js";
import { project } from "./project.js";
import { task } from "./task.js";

export const stickyBoard = pgTable(
  "sticky_board",
  {
    id: id(),
    projectId: uuid()
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    name: text().notNull(),
    // Matches stickyLayoutSchema in @devidian/shared.
    layout: text().notNull().default("blank"),
    handwriting: boolean().notNull().default(true),
    ...timestamps(),
  },
  (table) => [index().on(table.projectId)],
);

// The colours a project picked for its notes; without a row it has the usual ones.
export const stickyPalette = pgTable("sticky_palette", {
  projectId: uuid()
    .primaryKey()
    .references(() => project.id, { onDelete: "cascade" }),
  // Matches stickyColorsSchema in @devidian/shared.
  colors: jsonb().notNull(),
});

const place = {
  x: doublePrecision().notNull(),
  y: doublePrecision().notNull(),
};

export const stickySection = pgTable(
  "sticky_section",
  {
    id: id(),
    boardId: uuid()
      .notNull()
      .references(() => stickyBoard.id, { onDelete: "cascade" }),
    name: text().notNull().default(""),
    ...place,
    width: doublePrecision().notNull(),
    height: doublePrecision().notNull(),
    actions: boolean().notNull().default(false),
    // Stays for a while, so removing it can be undone.
    removedAt: timestamp({ withTimezone: true }),
    ...timestamps(),
  },
  (table) => [index().on(table.boardId)],
);

export const stickyNote = pgTable(
  "sticky_note",
  {
    id: id(),
    boardId: uuid()
      .notNull()
      .references(() => stickyBoard.id, { onDelete: "cascade" }),
    text: text().notNull().default(""),
    // The id of a colour of the project; the first one when that is gone.
    color: text().notNull(),
    ...place,
    z: integer().notNull().default(0),
    authorId: uuid().references(() => user.id, { onDelete: "set null" }),
    taskId: uuid().references(() => task.id, { onDelete: "set null" }),
    removedAt: timestamp({ withTimezone: true }),
    ...timestamps(),
  },
  (table) => [index().on(table.boardId), index().on(table.taskId)],
);
