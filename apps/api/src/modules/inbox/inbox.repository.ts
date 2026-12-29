import {
  and,
  chatMessage,
  desc,
  eq,
  exists,
  inArray,
  isNotNull,
  isNull,
  lte,
  min,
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
import type { Delivery } from "../notifications/delivery.js";
import { isAbout, isAboutComment, type Subject } from "./inbox-subject.js";
import { inboxTasks, selectRows, type NotificationRow } from "./inbox-rows.js";

export type NewNotification = Subject & {
  kind: NotificationKind;
  actorId: string;
  text?: string;
};

interface UnreadRow {
  taskId: string | null;
  vaultId: string | null;
  folderId: string | null;
  noteId: string | null;
  sprintId: string | null;
  meetingId: string | null;
  chatRoomId: string | null;
  pollId: string | null;
  total: number;
}

export interface Recipient extends Delivery {
  userId: string;
}

export interface InboxRepository {
  list: (userId: string, query: InboxQuery, limit: number) => Promise<NotificationRow[]>;
  tasks: (ids: string[]) => Promise<Map<string, InboxTask>>;
  // How many unread ones there are per thing they are about; the daily lists have none.
  unread: (userId: string) => Promise<UnreadRow[]>;
  latest: (userId: string) => Promise<Date | undefined>;
  // When the next bundle of email goes out to those who have one waiting before that time.
  nextEmails: (userIds: string[], before: Date) => Promise<Map<string, Date>>;
  add: (recipients: Recipient[], input: NewNotification) => Promise<void>;
  change: (userId: string, ids: string[], changes: NotificationChanges) => Promise<void>;
  // Marks what came of a chat, or of the thread it is in, up to this message. Tells whether there
  // was any.
  readChat: (userId: string, message: ChatPlace) => Promise<boolean>;
  // Gives whose it was.
  removeChat: (messageId: string) => Promise<string[]>;
  // Gives the ids it archived.
  archiveAll: (userId: string) => Promise<string[]>;
}

interface ChatPlace {
  id: string;
  roomId: string;
  parentId: string | null;
}

const about = {
  taskId: notification.taskId,
  vaultId: notification.vaultId,
  folderId: notification.folderId,
  noteId: notification.noteId,
  sprintId: notification.sprintId,
  meetingId: notification.meetingId,
  chatRoomId: notification.chatRoomId,
  pollId: notification.pollId,
};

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
      notification.inApp,
      VIEWS[query.view],
      ...filters.filter(([on]) => on).map(([, condition]) => condition),
    );
  }

  return {
    list: (userId, query, limit) => selectRows(db, matching(userId, query), query.sort, limit),
    tasks: (ids) => inboxTasks(db, ids),
    unread: (userId) =>
      db
        .select({ ...about, total: sql<number>`count(*)::int` })
        .from(notification)
        .where(
          and(
            eq(notification.userId, userId),
            notification.inApp,
            isNull(notification.readAt),
            isNull(notification.archivedAt),
          ),
        )
        .groupBy(...Object.values(about)),
    latest: async (userId) => {
      const [row] = await db
        .select({ at: notification.createdAt })
        .from(notification)
        .where(and(eq(notification.userId, userId), notification.inApp))
        .orderBy(desc(notification.createdAt))
        .limit(1);
      return row?.at;
    },
    nextEmails: async (userIds, before) => {
      const rows = await db
        .select({ userId: notification.userId, at: min(notification.emailAt) })
        .from(notification)
        .where(
          and(
            inArray(notification.userId, userIds),
            lte(notification.emailAt, before),
            eq(notification.emailTries, 0),
          ),
        )
        .groupBy(notification.userId);
      return new Map(rows.map(({ userId, at }) => [userId, at ?? before]));
    },
    add: async (recipients, input) => {
      if (recipients.length === 0) {
        return;
      }
      const userIds = recipients.map(({ userId }) => userId);
      await db.transaction(async (tx) => {
        // Trying out three dates in a row leaves one notification, about the last one.
        if (!isAboutComment(input)) {
          await tx
            .delete(notification)
            .where(
              and(
                inArray(notification.userId, userIds),
                isAbout(input),
                eq(notification.actorId, input.actorId),
                eq(notification.kind, input.kind),
                isNull(notification.readAt),
                isNull(notification.archivedAt),
                eq(notification.bookmarked, false),
              ),
            );
        }
        await tx
          .insert(notification)
          .values(recipients.map((recipient) => ({ ...input, ...recipient })));
      });
    },
    change: async (userId, ids, { read, archived, bookmarked }) => {
      await db
        .update(notification)
        .set({ readAt: since(read), archivedAt: since(archived), bookmarked })
        .where(and(eq(notification.userId, userId), inArray(notification.id, ids)));
    },
    readChat: async (userId, { id, roomId, parentId }) => {
      const upTo = db
        .select({ at: chatMessage.createdAt })
        .from(chatMessage)
        .where(eq(chatMessage.id, id));
      const read = db
        .select({ id: chatMessage.id })
        .from(chatMessage)
        .where(
          and(
            eq(chatMessage.roomId, roomId),
            sql`${chatMessage.parentId} is not distinct from ${parentId}::uuid`,
            lte(chatMessage.createdAt, sql`(${upTo})`),
          ),
        );
      const rows = await db
        .update(notification)
        .set({ readAt: new Date() })
        .where(
          and(
            eq(notification.userId, userId),
            isNull(notification.readAt),
            inArray(notification.chatMessageId, read),
          ),
        )
        .returning({ id: notification.id });
      return rows.length > 0;
    },
    removeChat: async (messageId) => {
      const rows = await db
        .delete(notification)
        .where(eq(notification.chatMessageId, messageId))
        .returning({ userId: notification.userId });
      return rows.map(({ userId }) => userId);
    },
    archiveAll: async (userId) => {
      const now = new Date();
      const rows = await db
        .update(notification)
        .set({ archivedAt: now })
        .where(
          and(eq(notification.userId, userId), notification.inApp, isNull(notification.archivedAt)),
        )
        .returning({ id: notification.id });
      return rows.map(({ id }) => id);
    },
  };
}
