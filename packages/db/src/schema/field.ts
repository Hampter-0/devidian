import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { id, timestamps } from "./columns.js";
import { project } from "./project.js";
import { task } from "./task.js";

// A custom field; projects add it, and library fields can be added by any project.
export const customField = pgTable("custom_field", {
  id: id(),
  name: text().notNull(),
  description: text(),
  // One of FIELD_TYPES in @devidian/shared.
  type: text().notNull(),
  // The type's own settings, shaped like fieldConfigSchema.
  config: jsonb().notNull().default({}),
  inLibrary: boolean().notNull().default(false),
  notify: boolean().notNull().default(false),
  createdById: uuid().references(() => user.id, { onDelete: "set null" }),
  // ID fields: the next number handed out; numbers are never reused.
  nextNumber: integer().notNull().default(1),
  ...timestamps(),
});

export const customFieldOption = pgTable(
  "custom_field_option",
  {
    id: id(),
    fieldId: uuid()
      .notNull()
      .references(() => customField.id, { onDelete: "cascade" }),
    name: text().notNull(),
    color: text().notNull(),
    position: doublePrecision().notNull(),
  },
  (table) => [index().on(table.fieldId)],
);

export const projectField = pgTable(
  "project_field",
  {
    projectId: uuid()
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    fieldId: uuid()
      .notNull()
      .references(() => customField.id, { onDelete: "cascade" }),
    position: doublePrecision().notNull(),
  },
  (table) => [primaryKey({ columns: [table.projectId, table.fieldId] }), index().on(table.fieldId)],
);

export const taskFieldValue = pgTable(
  "task_field_value",
  {
    taskId: uuid()
      .notNull()
      .references(() => task.id, { onDelete: "cascade" }),
    fieldId: uuid()
      .notNull()
      .references(() => customField.id, { onDelete: "cascade" }),
    // Shaped like fieldValueSchema; empty values are deleted rather than stored.
    value: jsonb().notNull(),
  },
  (table) => [primaryKey({ columns: [table.taskId, table.fieldId] }), index().on(table.fieldId)],
);
