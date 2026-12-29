import { index, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { session, user } from "./auth.js";
import { id, timestamps } from "./columns.js";

// A browser that shows notifications, also when the app is closed. Signing it out stops that.
export const pushDevice = pgTable(
  "push_device",
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    sessionId: uuid()
      .notNull()
      .references(() => session.id, { onDelete: "cascade" }),
    // Of a browser its address, of the Android app its token.
    endpoint: text().notNull().unique(),
    // The keys of the browser, to encrypt with. The app has none.
    p256dh: text(),
    auth: text(),
    ...timestamps(),
  },
  (table) => [index().on(table.userId), index().on(table.sessionId)],
);
