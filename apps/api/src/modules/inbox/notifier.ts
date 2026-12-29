import type { SettingKind } from "@devidian/shared";
import { deliveryOf, goesSomewhere } from "../notifications/delivery.js";
import type { NotificationPeople } from "../notifications/notification-people.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { ChatRooms } from "../chat/chat-rooms.js";
import type { DecisionAccess } from "../polls/decision-access.js";
import type { VaultAccess } from "../vault/vault-access.js";
import type { InboxRepository, NewNotification } from "./inbox.repository.js";

export type NotifiedEvent = NewNotification & { kind: SettingKind };

// Tells these people about something, except who did it and who can't open it.
export type Notify = (userIds: string[], event: NotifiedEvent) => Promise<void>;

// What asks something of you is mailed at once; the rest waits a while to come in one email.
const AT_ONCE: SettingKind[] = ["assigned", "mentioned", "shared", "today"];
const BUNDLED_FOR = 15 * 60 * 1000;

interface NotifierParts {
  inbox: Pick<InboxRepository, "add" | "nextEmails">;
  access: Pick<TaskAccessRepository, "visible">;
  people: Pick<NotificationPeople, "of">;
  vaultAccess: VaultAccess;
  chats: Pick<ChatRooms, "find">;
  decisions: DecisionAccess;
  // Hears whose inbox has something new.
  onAdded: (userIds: string[]) => void;
}

export function createNotifier(parts: NotifierParts): Notify {
  const { inbox, access, people, vaultAccess, chats, decisions, onAdded } = parts;

  async function canOpen(userId: string, event: NotifiedEvent) {
    if ("taskId" in event) {
      return (await access.visible(userId, [event.taskId])).has(event.taskId);
    }
    if ("chatRoomId" in event) {
      return (await chats.find(userId, event.chatRoomId)) !== undefined;
    }
    if ("pollId" in event) {
      return (await decisions.visible(userId, [event.pollId])).has(event.pollId);
    }
    return (await vaultAccess.visible(userId, [event])).size > 0;
  }

  async function emailTimes(userIds: string[], kind: SettingKind, now: Date) {
    if (AT_ONCE.includes(kind)) {
      return new Map(userIds.map((id) => [id, now]));
    }
    const later = new Date(now.getTime() + BUNDLED_FOR);
    const next = await inbox.nextEmails(userIds, later);
    return new Map(userIds.map((id) => [id, next.get(id) ?? later]));
  }

  return async (userIds, event) => {
    const others = [...new Set(userIds)].filter((id) => id !== event.actorId);
    const seen = await Promise.all(others.map((id) => canOpen(id, event)));
    const told = (await people.of(others.filter((_, index) => seen[index]))).map((person) => ({
      userId: person.id,
      channels: person.channels(person.settings.channels[event.kind]),
    }));
    const now = new Date();
    const mailed = told.filter(({ channels }) => channels.email).map(({ userId }) => userId);
    const times = await emailTimes(mailed, event.kind, now);
    const recipients = told
      .map(({ userId, channels }) => ({
        userId,
        ...deliveryOf(channels, now, times.get(userId)),
      }))
      .filter(goesSomewhere);
    await inbox.add(recipients, event);
    onAdded(recipients.filter(({ inApp }) => inApp).map(({ userId }) => userId));
  };
}
