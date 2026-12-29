import {
  and,
  eq,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  lte,
  notification,
  sql,
  type Database,
} from "@devidian/db";
import { selectRows, type NotificationRow } from "../inbox/inbox-rows.js";

// What waits to go out in one way: by email or as a push message.
export interface Outbox {
  // Whose there is.
  waiting: (now: Date) => Promise<string[]>;
  // Takes what is waiting for someone, so no other server sends it too. It comes back by itself
  // after a while, unless it is marked as sent.
  claim: (userId: string, now: Date) => Promise<NotificationRow[]>;
  sent: (ids: string[]) => Promise<void>;
  // Gives up on what keeps failing, and removes old ones that never were in an inbox.
  cleanUp: (now: Date) => Promise<void>;
}

const COLUMNS = {
  email: { at: "emailAt", tries: "emailTries" },
  push: { at: "pushAt", tries: "pushTries" },
} as const;

const MAX_TRIES = 5;
const KEPT_FOR = 7 * 24 * 60 * 60 * 1000;

export function createOutbox(db: Database, way: keyof typeof COLUMNS): Outbox {
  const { at: atKey, tries: triesKey } = COLUMNS[way];
  const at = notification[atKey];
  const tries = notification[triesKey];

  return {
    waiting: async (now) => {
      const rows = await db
        .selectDistinct({ userId: notification.userId })
        .from(notification)
        .where(and(lte(at, now), lt(tries, MAX_TRIES)));
      return rows.map(({ userId }) => userId);
    },
    claim: async (userId, now) => {
      const claimed = await db
        .update(notification)
        .set({
          [atKey]: sql`${now.toISOString()}::timestamptz + interval '5 minutes' * power(2, ${tries})`,
          [triesKey]: sql`${tries} + 1`,
        })
        .where(and(eq(notification.userId, userId), lte(at, now), lt(tries, MAX_TRIES)))
        .returning({ id: notification.id });
      if (claimed.length === 0) {
        return [];
      }
      const ids = claimed.map(({ id }) => id);
      const rows = await selectRows(db, inArray(notification.id, ids), "newest", ids.length);
      return rows.reverse();
    },
    sent: async (ids) => {
      await db
        .update(notification)
        .set({ [atKey]: null })
        .where(inArray(notification.id, ids));
    },
    cleanUp: async (now) => {
      await db
        .update(notification)
        .set({ [atKey]: null })
        .where(and(isNotNull(at), lte(at, now), gte(tries, MAX_TRIES)));
      await db
        .delete(notification)
        .where(
          and(
            eq(notification.inApp, false),
            isNull(notification.emailAt),
            isNull(notification.pushAt),
            lt(notification.createdAt, new Date(now.getTime() - KEPT_FOR)),
          ),
        );
    },
  };
}
