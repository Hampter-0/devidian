import {
  and,
  desc,
  eq,
  exists,
  inArray,
  isNotNull,
  isNull,
  notification,
  sql,
  task,
  taskAssignee,
  type Database,
} from "@devidian/db";
import type {
  InboxQuery,
  InboxTask,
  InboxView,
  NotificationChanges,
  NotificationKind,
} from "@devidian/shared";
import { inboxTasks, selectRows, type NotificationRow } from "./inbox-rows.js";

export interface NewNotification {
  kind: NotificationKind;
  taskId: string;
  actorId: string;
  storyId?: string;
  text?: string;
}

export interface InboxRepository {
  list: (userId: string, query: InboxQuery, limit: number) => Promise<NotificationRow[]>;
  tasks: (ids: string[]) => Promise<Map<string, InboxTask>>;
  // How many unread ones there are per task; the daily lists have none.
  unread: (userId: string) => Promise<{ taskId: string | null; total: number }[]>;
  latest: (userId: string) => Promise<Date | undefined>;
  add: (userIds: string[], input: NewNotification) => Promise<void>;
  change: (userId: string, ids: string[], changes: NotificationChanges) => Promise<void>;
  // Gives the ids it archived.
  archiveAll: (userId: string) => Promise<string[]>;
}

const VIEWS: Record<InboxView, ReturnType<typeof and>> = {
  activity: isNull(notification.archivedAt),
  bookmarks: eq(notification.bookmarked, true),
  archive: isNotNull(notification.archivedAt),
  mentions: and(eq(notification.kind, "mentioned"), isNull(notification.archivedAt)),
};

function since(on: boolean | undefined) {
  if (on === undefined) {
    return undefined;
  }
  if (on) {
    return new Date();
  }
  return null;
}

export function createInboxRepository(db: Database): InboxRepository {
  const assignedTo = (userId: string) =>
    exists(
      db
        .select({ one: sql`1` })
        .from(taskAssignee)
        .where(and(eq(taskAssignee.taskId, notification.taskId), eq(taskAssignee.userId, userId))),
    );
  const assignedBy = (userId: string) =>
    exists(
      db
        .select({ one: sql`1` })
        .from(task)
        .innerJoin(taskAssignee, eq(taskAssignee.taskId, task.id))
        .where(
          and(
            eq(task.id, notification.taskId),
            eq(task.createdById, userId),
            sql`${taskAssignee.userId} <> ${userId}`,
          ),
        ),
    );

  function matching(userId: string, query: InboxQuery) {
    const filters: [boolean, ReturnType<typeof and>][] = [
      [query.unread, isNull(notification.readAt)],
      [query.mentions, eq(notification.kind, "mentioned")],
      [query.assignedToMe, assignedTo(userId)],
      [query.assignedByMe, assignedBy(userId)],
      [query.from !== undefined, eq(notification.actorId, query.from ?? userId)],
    ];
    return and(
      eq(notification.userId, userId),
      VIEWS[query.view],
      ...filters.filter(([on]) => on).map(([, condition]) => condition),
    );
  }

  return {
    list: (userId, query, limit) => selectRows(db, matching(userId, query), query.sort, limit),
    tasks: (ids) => inboxTasks(db, ids),
    unread: (userId) =>
      db
        .select({ taskId: notification.taskId, total: sql<number>`count(*)::int` })
        .from(notification)
        .where(
          and(
            eq(notification.userId, userId),
            isNull(notification.readAt),
            isNull(notification.archivedAt),
          ),
        )
        .groupBy(notification.taskId),
    latest: async (userId) => {
      const [row] = await db
        .select({ at: notification.createdAt })
        .from(notification)
        .where(eq(notification.userId, userId))
        .orderBy(desc(notification.createdAt))
        .limit(1);
      return row?.at;
    },
    add: async (userIds, input) => {
      if (userIds.length === 0) {
        return;
      }
      await db.transaction(async (tx) => {
        // Trying out three dates in a row leaves one notification, about the last one.
        if (!input.storyId) {
          await tx
            .delete(notification)
            .where(
              and(
                inArray(notification.userId, userIds),
                eq(notification.taskId, input.taskId),
                eq(notification.actorId, input.actorId),
                eq(notification.kind, input.kind),
                isNull(notification.readAt),
                isNull(notification.archivedAt),
                eq(notification.bookmarked, false),
              ),
            );
        }
        await tx.insert(notification).values(userIds.map((userId) => ({ ...input, userId })));
      });
    },
    change: async (userId, ids, { read, archived, bookmarked }) => {
      await db
        .update(notification)
        .set({ readAt: since(read), archivedAt: since(archived), bookmarked })
        .where(and(eq(notification.userId, userId), inArray(notification.id, ids)));
    },
    archiveAll: async (userId) => {
      const now = new Date();
      const rows = await db
        .update(notification)
        .set({ archivedAt: now })
        .where(and(eq(notification.userId, userId), isNull(notification.archivedAt)))
        .returning({ id: notification.id });
      return rows.map(({ id }) => id);
    },
  };
}
