import {
  type AnyPgColumn,
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { id, timestamps } from "./columns.js";
import { project } from "./project.js";
import { section } from "./section.js";
import { sprint } from "./sprint.js";

// Matches taskPrioritySchema in @devidian/shared.
export const taskPriority = pgEnum("task_priority", ["none", "low", "medium", "high", "urgent"]);

// Match taskTypeSchema and approvalSchema in @devidian/shared.
export const taskType = pgEnum("task_type", ["task", "milestone", "approval"]);
export const approvalStatus = pgEnum("approval_status", [
  "pending",
  "approved",
  "changes_requested",
  "rejected",
]);

export const task = pgTable(
  "task",
  {
    id: id(),
    projectId: uuid()
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    // Shown with the project key, e.g. DEV-42.
    number: integer().notNull(),
    // Tasks without a section are shown above the first one; deleting a section moves its tasks there.
    sectionId: uuid().references(() => section.id, { onDelete: "set null" }),
    // A subtask; only one level deep, and it goes when its parent goes.
    parentId: uuid().references((): AnyPgColumn => task.id, { onDelete: "cascade" }),
    // Tasks without a sprint are in the backlog; subtasks go along with their task.
    sprintId: uuid().references(() => sprint.id, { onDelete: "set null" }),
    title: text().notNull(),
    description: text().notNull().default(""),
    // A fraction, so a task can move between two others without renumbering the rest.
    position: doublePrecision().notNull(),
    completedAt: timestamp({ withTimezone: true }),
    // A day without a time: due on 17 December wherever you are.
    dueDate: date({ mode: "string" }),
    startDate: date({ mode: "string" }),
    // A time on the clock such as 09:30, only next to its day.
    dueTime: text(),
    startTime: text(),
    // Matches repeatSchema in @devidian/shared.
    repeat: jsonb(),
    type: taskType().notNull().default("task"),
    // Only means something for an approval.
    approval: approvalStatus().notNull().default("pending"),
    // Everyone in the workspace can find and open it, whatever project it is in.
    isPublic: boolean().notNull().default(false),
    // Matches cardImageSchema in @devidian/shared.
    cardImage: text().notNull().default("board"),
    priority: taskPriority().notNull().default("none"),
    // In points, for planning sprints.
    estimate: integer(),
    createdById: uuid().references(() => user.id, { onDelete: "set null" }),
    ...timestamps(),
  },
  // Also serves as the index for listing a project's tasks.
  (table) => [
    unique().on(table.projectId, table.number),
    index().on(table.parentId),
    index().on(table.sprintId),
  ],
);

export const taskAssignee = pgTable(
  "task_assignee",
  {
    taskId: uuid()
      .notNull()
      .references(() => task.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // Keeps people in the order they were added.
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.taskId, table.userId] }), index().on(table.userId)],
);
