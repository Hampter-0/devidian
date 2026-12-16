import { index, pgTable, primaryKey, text, unique, uuid } from "drizzle-orm/pg-core";
import { id, timestamps } from "./columns.js";
import { project } from "./project.js";
import { task } from "./task.js";

// A project's labels, such as fix or feature; tasks can have several.
export const label = pgTable(
  "label",
  {
    id: id(),
    projectId: uuid()
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    name: text().notNull(),
    color: text().notNull(),
    ...timestamps(),
  },
  (table) => [unique().on(table.projectId, table.name)],
);

export const taskLabel = pgTable(
  "task_label",
  {
    taskId: uuid()
      .notNull()
      .references(() => task.id, { onDelete: "cascade" }),
    labelId: uuid()
      .notNull()
      .references(() => label.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.taskId, table.labelId] }), index().on(table.labelId)],
);
