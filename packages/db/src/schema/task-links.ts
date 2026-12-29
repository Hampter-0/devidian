import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { id } from "./columns.js";
import { project } from "./project.js";
import { section } from "./section.js";
import { task } from "./task.js";

// The projects a task is in besides its own, each with its own place for it.
export const taskProject = pgTable(
  "task_project",
  {
    taskId: uuid()
      .notNull()
      .references(() => task.id, { onDelete: "cascade" }),
    projectId: uuid()
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    sectionId: uuid().references(() => section.id, { onDelete: "set null" }),
    position: doublePrecision().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.taskId, table.projectId] }),
    index().on(table.projectId),
  ],
);

// The number a task had in a project it left, so it gets the same one when it comes back.
export const taskNumber = pgTable(
  "task_number",
  {
    projectId: uuid()
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    taskId: uuid()
      .notNull()
      .references(() => task.id, { onDelete: "cascade" }),
    number: integer().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.projectId, table.taskId] }),
    unique().on(table.projectId, table.number),
  ],
);

// People who follow a task and hear about it.
export const taskCollaborator = pgTable(
  "task_collaborator",
  {
    taskId: uuid()
      .notNull()
      .references(() => task.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // Lets them open the task without seeing its project. Off for who follows it just by making it
    // or having it assigned, so leaving the project still closes it for them.
    grantsAccess: boolean().notNull().default(true),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.taskId, table.userId] }), index().on(table.userId)],
);

export const taskLike = pgTable(
  "task_like",
  {
    taskId: uuid()
      .notNull()
      .references(() => task.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.taskId, table.userId] })],
);

// The blocked task waits until the blocking one is done.
export const taskDependency = pgTable(
  "task_dependency",
  {
    blockingId: uuid()
      .notNull()
      .references(() => task.id, { onDelete: "cascade" }),
    blockedId: uuid()
      .notNull()
      .references(() => task.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.blockingId, table.blockedId] }),
    index().on(table.blockedId),
  ],
);

// Matches storyKindSchema in @devidian/shared.
export const storyKind = pgEnum("story_kind", [
  "comment",
  "completed",
  "reopened",
  "renamed",
  "assigned",
  "due",
  "project_added",
  "project_removed",
  "public",
  "private",
  "type",
  "approval",
  "merged",
  "attached",
  "sprint",
  "pull_opened",
  "pull_merged",
]);

// What happened to a task: comments people wrote and changes worth remembering.
export const taskStory = pgTable(
  "task_story",
  {
    id: id(),
    taskId: uuid()
      .notNull()
      .references(() => task.id, { onDelete: "cascade" }),
    authorId: uuid().references(() => user.id, { onDelete: "set null" }),
    kind: storyKind().notNull(),
    // The comment, or what changed: a new name, a date, a project.
    text: text().notNull().default(""),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    editedAt: timestamp({ withTimezone: true }),
    // The comment a reply is under.
    parentId: uuid().references((): AnyPgColumn => taskStory.id, { onDelete: "cascade" }),
    pinned: boolean().notNull().default(false),
  },
  (table) => [index().on(table.taskId, table.createdAt)],
);

export const storyReaction = pgTable(
  "story_reaction",
  {
    storyId: uuid()
      .notNull()
      .references(() => taskStory.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    emoji: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.storyId, table.userId, table.emoji] })],
);
