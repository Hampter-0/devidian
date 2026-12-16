import { doublePrecision, pgTable, primaryKey, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { section } from "./section.js";
import { task } from "./task.js";

// Where a task from another project sits in someone's My tasks; their own tasks use the task itself.
export const myTaskPlace = pgTable(
  "my_task_place",
  {
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    taskId: uuid()
      .notNull()
      .references(() => task.id, { onDelete: "cascade" }),
    sectionId: uuid().references(() => section.id, { onDelete: "set null" }),
    position: doublePrecision().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.taskId] })],
);
