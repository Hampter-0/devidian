import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { id, timestamps } from "./columns.js";
import { project } from "./project.js";

// Matches webhookKindSchema in @devidian/shared.
export const webhookKind = pgEnum("webhook_kind", ["slack", "discord", "teams", "json"]);
export const webhookDeliveryState = pgEnum("webhook_delivery_state", ["waiting", "sent", "failed"]);

export const webhook = pgTable(
  "webhook",
  {
    id: id(),
    // Without one it is about every project its creator can see.
    projectId: uuid().references(() => project.id, { onDelete: "cascade" }),
    createdById: uuid().references(() => user.id, { onDelete: "set null" }),
    name: text().notNull(),
    kind: webhookKind().notNull(),
    url: text().notNull(),
    // Signs what is sent, so it can't be kept as a hash.
    secret: text().notNull(),
    // Matches webhookEventSchema in @devidian/shared.
    events: text().array().notNull(),
    active: boolean().notNull().default(true),
    ...timestamps(),
  },
  (table) => [index().on(table.projectId)],
);

export const webhookDelivery = pgTable(
  "webhook_delivery",
  {
    id: id(),
    webhookId: uuid()
      .notNull()
      .references(() => webhook.id, { onDelete: "cascade" }),
    event: text().notNull(),
    // What it is about, to put changes shortly after each other together.
    subjectId: uuid(),
    payload: jsonb().notNull(),
    state: webhookDeliveryState().notNull().default("waiting"),
    status: integer(),
    error: text(),
    tries: integer().notNull().default(0),
    // Only while it waits.
    nextAt: timestamp({ withTimezone: true }),
    triedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index().on(table.webhookId, table.createdAt),
    index().on(table.nextAt),
    index().on(table.subjectId),
  ],
);
