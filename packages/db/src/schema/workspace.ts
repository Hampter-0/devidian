import { boolean, jsonb, pgTable, text } from "drizzle-orm/pg-core";
import { id, timestamps } from "./columns.js";

// One row per installation; created by the setup wizard.
export const workspace = pgTable("workspace", {
  id: id(),
  name: text().notNull(),
  // File name inside DATA_DIR/uploads; null means the Devidian logo is shown.
  logo: text(),
  // Same place; a square PNG for the browser tab and the installed app.
  icon: text(),
  // Like #7c5cff; null means the colour of Devidian.
  accent: text(),
  // Changes to the built-in notification settings; matches notificationChangesSchema.
  notificationDefaults: jsonb(),
  // Whether people can make an account without an invite, and with which email domains.
  registrationOpen: boolean().notNull().default(false),
  registrationDomains: text().array().notNull().default([]),
  // Whether everyone with a password has to set up two-step verification.
  twoFactorRequired: boolean().notNull().default(false),
  ...timestamps(),
});
