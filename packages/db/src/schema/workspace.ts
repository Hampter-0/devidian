import { jsonb, pgTable, text } from "drizzle-orm/pg-core";
import { id, timestamps } from "./columns.js";

// One row per installation; created by the setup wizard.
export const workspace = pgTable("workspace", {
  id: id(),
  name: text().notNull(),
  // File name inside DATA_DIR/uploads; null means the Devidian logo is shown.
  logo: text(),
  // Changes to the built-in notification settings; matches notificationChangesSchema.
  notificationDefaults: jsonb(),
  ...timestamps(),
});
