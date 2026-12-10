import { timestamp, uuid } from "drizzle-orm/pg-core";

export function id() {
  return uuid().primaryKey().defaultRandom();
}

export function timestamps() {
  return {
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  };
}
