import { sql } from "drizzle-orm";
import {
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./columns.js";
import { project } from "./project.js";

// A stretch of time a project works in. Planned until it starts, then active until it is completed.
export const sprint = pgTable(
  "sprint",
  {
    id: id(),
    projectId: uuid()
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    name: text().notNull(),
    goal: text().notNull().default(""),
    startDate: date({ mode: "string" }),
    endDate: date({ mode: "string" }),
    startedAt: timestamp({ withTimezone: true }),
    completedAt: timestamp({ withTimezone: true }),
    // What was in it when it started; empty for one from before this was kept.
    plannedTasks: integer(),
    plannedPoints: integer(),
    ...timestamps(),
  },
  (table) => [
    index().on(table.projectId),
    // One active sprint at a time, also when two people start one at once.
    uniqueIndex("sprint_active_unique")
      .on(table.projectId)
      .where(sql`${table.startedAt} is not null and ${table.completedAt} is null`),
  ],
);
