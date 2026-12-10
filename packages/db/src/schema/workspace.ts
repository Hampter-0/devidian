import { pgTable, text } from "drizzle-orm/pg-core";
import { id, timestamps } from "./columns.js";

// One row per installation; created by the setup wizard.
export const workspace = pgTable("workspace", {
  id: id(),
  name: text().notNull(),
  ...timestamps(),
});
