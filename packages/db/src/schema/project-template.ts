import { boolean, index, jsonb, pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";
import { storedFile } from "./attachment.js";
import { user } from "./auth.js";
import { id, timestamps } from "./columns.js";

// A copy of what a project had, to start other projects with.
export const projectTemplate = pgTable(
  "project_template",
  {
    id: id(),
    name: text().notNull(),
    description: text().notNull().default(""),
    // Everyone in the workspace can use it, instead of only who made it.
    shared: boolean().notNull().default(false),
    // Matches templateContentSchema in the API.
    content: jsonb().notNull(),
    createdById: uuid().references(() => user.id, { onDelete: "set null" }),
    ...timestamps(),
  },
  (table) => [index().on(table.createdById)],
);

export const projectTemplateFile = pgTable(
  "project_template_file",
  {
    templateId: uuid()
      .notNull()
      .references(() => projectTemplate.id, { onDelete: "cascade" }),
    // What the content calls it: the id it had in the project.
    sourceId: uuid().notNull(),
    fileId: uuid()
      .notNull()
      .references(() => storedFile.id),
    name: text().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.templateId, table.sourceId] }),
    index().on(table.fileId),
  ],
);
