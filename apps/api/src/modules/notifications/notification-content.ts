import type { InboxTask } from "@devidian/shared";
import type { NotificationEntry } from "../email/templates/notifications.js";
import { taskIdsOf, vaultRefsOf, type NotificationRow } from "../inbox/inbox-rows.js";
import type { MeetingNoticesRepository } from "../meetings/meeting-notices.repository.js";
import type { SprintEndsRepository } from "../sprints/sprint-ends.repository.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import { chatsBehind, type ChatRooms } from "../chat/chat-rooms.js";
import type { DecisionAccess } from "../polls/decision-access.js";
import type { VaultAccess } from "../vault/vault-access.js";
import { entryMaker } from "./notification-entries.js";

export interface WrittenNotification {
  item: NotificationRow["item"];
  entries: NotificationEntry[];
}

// Puts notifications into words, without those about something this person can't open anymore.
export type WriteNotifications = (
  userId: string,
  rows: NotificationRow[],
  today: string,
) => Promise<WrittenNotification[]>;

interface ContentParts {
  tasks: (ids: string[]) => Promise<Map<string, InboxTask>>;
  access: Pick<TaskAccessRepository, "visible">;
  vaultAccess: VaultAccess;
  sprints: Pick<SprintEndsRepository, "visible">;
  meetings: Pick<MeetingNoticesRepository, "visible">;
  chats: Pick<ChatRooms, "of">;
  decisions: DecisionAccess;
  appUrl: string;
}

export function createWriteNotifications(parts: ContentParts): WriteNotifications {
  const { access, vaultAccess, sprints, meetings, chats, decisions, appUrl } = parts;

  return async (userId, rows, today) => {
    const items = rows.map(({ item }) => item);
    const visible = await access.visible(userId, rows.flatMap(taskIdsOf));
    const toEntries = entryMaker(appUrl, today, {
      tasks: await parts.tasks([...visible]),
      vaultItems: await vaultAccess.visible(userId, items.flatMap(vaultRefsOf)),
      sprints: await sprints.visible(
        userId,
        items.flatMap(({ sprintId }) => sprintId ?? []),
      ),
      meetings: await meetings.visible(
        userId,
        items.flatMap(({ meetingId }) => meetingId ?? []),
      ),
      chats: await chatsBehind(chats, userId, items),
      decisions: await decisions.visible(
        userId,
        items.flatMap(({ pollId }) => pollId ?? []),
      ),
    });
    return rows
      .map((row) => ({ item: row.item, entries: toEntries(row) }))
      .filter(({ entries }) => entries.length > 0);
  };
}
