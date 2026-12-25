import { boolean, index, jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { id, timestamps } from "./columns.js";

// Filters over the tasks of every project, kept to come back to.
export const savedView = pgTable(
  "saved_view",
  {
    id: id(),
    name: text().notNull(),
    // Matches viewLayoutSchema in @devidian/shared.
    layout: text().notNull(),
    settings: jsonb().notNull(),
    shared: boolean().notNull().default(false),
    createdById: uuid().references(() => user.id, { onDelete: "set null" }),
    ...timestamps(),
  },
  (table) => [index().on(table.createdById)],
);
