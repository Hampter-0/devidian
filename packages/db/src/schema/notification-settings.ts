import { index, jsonb, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { task } from "./task.js";

// Only what someone changed; the rest follows the workspace.
export const notificationPreference = pgTable("notification_preference", {
  userId: uuid()
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  // Matches notificationChangesSchema in @devidian/shared.
  settings: jsonb().notNull(),
});

// When someone wants to be reminded of this task, instead of their usual moments.
export const taskReminder = pgTable(
  "task_reminder",
  {
    taskId: uuid()
      .notNull()
      .references(() => task.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // Matches remindersSchema in @devidian/shared.
    moments: jsonb().notNull(),
  },
  (table) => [primaryKey({ columns: [table.taskId, table.userId] }), index().on(table.userId)],
);

// Until when a recurring job has done its work, so it picks up there after a restart.
export const jobRun = pgTable("job_run", {
  name: text().primaryKey(),
  ranUntil: timestamp({ withTimezone: true }).notNull(),
});
