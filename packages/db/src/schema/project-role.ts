import { index, pgTable, primaryKey, text, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { user } from "./auth.js";
import { id, timestamps } from "./columns.js";
import { project } from "./project.js";

// What people can do in a project, for the whole workspace. Permissions are something else.
export const projectRole = pgTable(
  "project_role",
  { id: id(), name: text().notNull(), color: text().notNull(), ...timestamps() },
  (table) => [uniqueIndex("project_role_name_unique").on(sql`lower(${table.name})`)],
);

export const projectRolePerson = pgTable(
  "project_role_person",
  {
    projectId: uuid()
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    roleId: uuid()
      .notNull()
      .references(() => projectRole.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.projectId, table.userId, table.roleId] }),
    index().on(table.roleId),
  ],
);
