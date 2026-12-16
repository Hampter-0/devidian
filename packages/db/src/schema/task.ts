import {
  date,
  doublePrecision,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { id, timestamps } from "./columns.js";
import { project } from "./project.js";

export const task = pgTable(
  "task",
  {
    id: id(),
    projectId: uuid()
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    // Shown with the project key, e.g. DEV-42.
    number: integer().notNull(),
    title: text().notNull(),
    description: text().notNull().default(""),
    // A fraction, so a task can move between two others without renumbering the rest.
    position: doublePrecision().notNull(),
    completedAt: timestamp({ withTimezone: true }),
    assigneeId: uuid().references(() => user.id, { onDelete: "set null" }),
    // A day without a time, like Asana: due on 17 December wherever you are.
    dueDate: date({ mode: "string" }),
    createdById: uuid().references(() => user.id, { onDelete: "set null" }),
    ...timestamps(),
  },
  // Also serves as the index for listing a project's tasks.
  (table) => [unique().on(table.projectId, table.number)],
);
