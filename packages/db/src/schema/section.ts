import { doublePrecision, index, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { id, timestamps } from "./columns.js";
import { project } from "./project.js";

// A named group of tasks within a project, shown in the list in this order.
export const section = pgTable(
  "section",
  {
    id: id(),
    projectId: uuid()
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    name: text().notNull(),
    position: doublePrecision().notNull(),
    ...timestamps(),
  },
  (table) => [index().on(table.projectId)],
);
