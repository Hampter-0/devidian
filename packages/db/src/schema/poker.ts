import { boolean, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { project } from "./project.js";
import { task } from "./task.js";

// Where the people of a project estimate a task together.
export const pokerTable = pgTable("poker_table", {
  projectId: uuid()
    .primaryKey()
    .references(() => project.id, { onDelete: "cascade" }),
  taskId: uuid().references(() => task.id, { onDelete: "set null" }),
  // Matches pokerDeckSchema in @devidian/shared.
  deck: text().notNull().default("points"),
  revealed: boolean().notNull().default(false),
});

export const pokerSeat = pgTable(
  "poker_seat",
  {
    projectId: uuid()
      .notNull()
      .references(() => pokerTable.projectId, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    card: text(),
    // The page of someone who is there tells so every few seconds.
    seenAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.projectId, table.userId] })],
);
