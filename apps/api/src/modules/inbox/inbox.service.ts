import type {
  ChangeNotificationsInput,
  InboxPage,
  InboxQuery,
  SessionUser,
  Unread,
} from "@devidian/shared";
import { chatsBehind, type ChatRooms } from "../chat/chat-rooms.js";
import type { MeetingNoticesRepository } from "../meetings/meeting-notices.repository.js";
import type { SprintEndsRepository } from "../sprints/sprint-ends.repository.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { VaultAccess } from "../vault/vault-access.js";
import { taskIdsOf, toNotification, vaultItemOf, vaultRefsOf } from "./inbox-rows.js";
import type { InboxRepository } from "./inbox.repository.js";

export interface InboxService {
  list: (actor: SessionUser, query: InboxQuery) => Promise<InboxPage>;
  unread: (actor: SessionUser) => Promise<Unread>;
  change: (actor: SessionUser, input: ChangeNotificationsInput) => Promise<void>;
  archiveAll: (actor: SessionUser) => Promise<string[]>;
}

interface InboxServiceParts {
  inbox: InboxRepository;
  access: Pick<TaskAccessRepository, "visible">;
  vaultAccess: VaultAccess;
  sprints: Pick<SprintEndsRepository, "visible">;
  meetings: Pick<MeetingNoticesRepository, "visible">;
  chats: Pick<ChatRooms, "of">;
}

// Notifications about something you can no longer open stay hidden.
export function createInboxService(parts: InboxServiceParts): InboxService {
  const { inbox, access, vaultAccess, sprints, meetings, chats } = parts;

  return {
    list: async (actor, query) => {
      const rows = await inbox.list(actor.id, query, query.limit + 1);
      const shown = rows.slice(0, query.limit);
      const [visible, vaultItems, seenSprints, seenMeetings, seenChats] = await Promise.all([
        access.visible(actor.id, [...new Set(shown.flatMap(taskIdsOf))]),
        vaultAccess.visible(
          actor.id,
          shown.flatMap(({ item }) => vaultRefsOf(item)),
        ),
        sprints.visible(
          actor.id,
          shown.flatMap(({ item }) => item.sprintId ?? []),
        ),
        meetings.visible(
          actor.id,
          shown.flatMap(({ item }) => item.meetingId ?? []),
        ),
        chatsBehind(
          chats,
          actor.id,
          shown.map(({ item }) => item),
        ),
      ]);
      const tasks = await inbox.tasks([...visible]);
      const items = shown
        .map((row) => toNotification(row, tasks, vaultItems, seenSprints, seenMeetings, seenChats))
        .filter(
          ({ kind, task, vaultItem, sprint, meeting, chat }) =>
            kind === "today" || (task ?? vaultItem ?? sprint ?? meeting ?? chat) !== null,
        );
      return { items, more: rows.length > query.limit };
    },
    unread: async (actor) => {
      const [rows, latest] = await Promise.all([inbox.unread(actor.id), inbox.latest(actor.id)]);
      const [visible, vaultItems, seenSprints, seenMeetings, seenChats] = await Promise.all([
        access.visible(
          actor.id,
          rows.flatMap(({ taskId }) => taskId ?? []),
        ),
        vaultAccess.visible(actor.id, rows.flatMap(vaultRefsOf)),
        sprints.visible(
          actor.id,
          rows.flatMap(({ sprintId }) => sprintId ?? []),
        ),
        meetings.visible(
          actor.id,
          rows.flatMap(({ meetingId }) => meetingId ?? []),
        ),
        chatsBehind(chats, actor.id, rows),
      ]);
      const count = rows
        .filter((row) => {
          if (row.vaultId) {
            return vaultItemOf(row, vaultItems) !== null;
          }
          if (row.chatRoomId) {
            return seenChats.has(row.chatRoomId);
          }
          if (row.meetingId) {
            return seenMeetings.has(row.meetingId);
          }
          if (row.sprintId) {
            return seenSprints.has(row.sprintId);
          }
          return row.taskId === null || visible.has(row.taskId);
        })
        .reduce((sum, { total }) => sum + total, 0);
      return { count, latest: latest?.toISOString() ?? null };
    },
    change: (actor, { ids, ...changes }) => inbox.change(actor.id, ids, changes),
    archiveAll: (actor) => inbox.archiveAll(actor.id),
  };
}
