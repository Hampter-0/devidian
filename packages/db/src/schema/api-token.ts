import { index, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { id } from "./columns.js";

// Matches apiTokenAccessSchema in @devidian/shared.
export const apiTokenAccess = pgEnum("api_token_access", ["read", "write"]);

export const apiToken = pgTable(
  "api_token",
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text().notNull(),
    access: apiTokenAccess().notNull(),
    // SHA-256, so a copy of the database gives nobody a working token.
    hash: text().notNull().unique(),
    ending: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp({ withTimezone: true }),
    lastUsedAt: timestamp({ withTimezone: true }),
  },
  (table) => [index().on(table.userId)],
);
