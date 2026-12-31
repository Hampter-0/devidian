import { boolean, index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user, userRole } from "./auth.js";
import { id, timestamps } from "./columns.js";

export const invitation = pgTable(
  "invitation",
  {
    id: id(),
    // Null for a link invite: whoever opens the link picks their own email.
    email: text(),
    role: userRole().notNull().default("member"),
    // Only a SHA-256 hash is stored, so a database leak doesn't hand out working links.
    tokenHash: text().notNull().unique(),
    invitedById: uuid().references(() => user.id, { onDelete: "set null" }),
    // Asked for by the person, as registration is open.
    selfRegistered: boolean().notNull().default(false),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    // How many people can join with it, and how many did.
    maxUses: integer().notNull().default(1),
    uses: integer().notNull().default(0),
    // Set once the last of them joined.
    acceptedAt: timestamp({ withTimezone: true }),
    ...timestamps(),
  },
  (table) => [index().on(table.email)],
);
