import {
  boolean,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { id, timestamps } from "./columns.js";
import { team } from "./team.js";

export const project = pgTable("project", {
  id: id(),
  // Short code in task ids such as DEV-42, and in the project URL.
  key: text().notNull().unique(),
  name: text().notNull(),
  color: text().notNull(),
  createdById: uuid().references(() => user.id, { onDelete: "set null" }),
  archivedAt: timestamp({ withTimezone: true }),
  // Set on someone's personal project, whose tasks show in their My tasks and nowhere else.
  ownerId: uuid()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  // Cards on the board show the newest image of their task.
  cardImages: boolean().notNull().default(false),
  // Highest task number handed out so far; numbers are never reused.
  taskCounter: integer().notNull().default(0),
  ...timestamps(),
});

// Access is the union of direct members and the members of linked teams.
export const projectMember = pgTable(
  "project_member",
  {
    projectId: uuid()
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.projectId, table.userId] }), index().on(table.userId)],
);

export const projectTeam = pgTable(
  "project_team",
  {
    projectId: uuid()
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    teamId: uuid()
      .notNull()
      .references(() => team.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.projectId, table.teamId] }), index().on(table.teamId)],
);

// Pins are personal: each person picks the projects at the top of their own sidebar.
export const projectPin = pgTable(
  "project_pin",
  {
    projectId: uuid()
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.projectId, table.userId] })],
);
