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
import type { InboxTask } from "@devidian/shared";
import { inboxTasks, selectRows, type NotificationRow } from "../inbox/inbox-rows.js";

export interface NotificationMailRepository {
  waiting: (now: Date) => Promise<string[]>;
  // Takes what is waiting for someone, so no other server sends it too. It comes back by itself
  // after a while, unless it is marked as sent.
  claim: (userId: string, now: Date) => Promise<NotificationRow[]>;
  tasks: (ids: string[]) => Promise<Map<string, InboxTask>>;
  sent: (ids: string[]) => Promise<void>;
  // Gives up on what keeps failing, and removes old ones that never were in an inbox.
  cleanUp: (now: Date) => Promise<void>;
}

const MAX_TRIES = 5;
const KEPT_FOR = 7 * 24 * 60 * 60 * 1000;

export function createNotificationMailRepository(db: Database): NotificationMailRepository {
  return {
    waiting: async (now) => {
      const rows = await db
        .selectDistinct({ userId: notification.userId })
        .from(notification)
        .where(and(lte(notification.emailAt, now), lt(notification.emailTries, MAX_TRIES)));
      return rows.map(({ userId }) => userId);
    },
    claim: async (userId, now) => {
      const claimed = await db
        .update(notification)
        .set({
          emailAt: sql`${now.toISOString()}::timestamptz + interval '5 minutes' * power(2, ${notification.emailTries})`,
          emailTries: sql`${notification.emailTries} + 1`,
        })
        .where(
          and(
            eq(notification.userId, userId),
            lte(notification.emailAt, now),
            lt(notification.emailTries, MAX_TRIES),
          ),
        )
        .returning({ id: notification.id });
      if (claimed.length === 0) {
        return [];
      }
      const ids = claimed.map(({ id }) => id);
      const rows = await selectRows(db, inArray(notification.id, ids), "newest", ids.length);
      return rows.reverse();
    },
    tasks: (ids) => inboxTasks(db, ids),
    sent: async (ids) => {
      await db.update(notification).set({ emailAt: null }).where(inArray(notification.id, ids));
    },
    cleanUp: async (now) => {
      await db
        .update(notification)
        .set({ emailAt: null })
        .where(
          and(
            isNotNull(notification.emailAt),
            lte(notification.emailAt, now),
            gte(notification.emailTries, MAX_TRIES),
          ),
        );
      await db
        .delete(notification)
        .where(
          and(
            eq(notification.inApp, false),
            isNull(notification.emailAt),
            lt(notification.createdAt, new Date(now.getTime() - KEPT_FOR)),
          ),
        );
    },
  };
}
