import type { SettingKind } from "@devidian/shared";
import type { NotificationPeople } from "../notifications/notification-people.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { InboxRepository, NewNotification } from "./inbox.repository.js";

export interface TaskEvent extends NewNotification {
  kind: SettingKind;
}

// Tells these people about something, except who did it and who can't open the task.
export type Notify = (userIds: string[], event: TaskEvent) => Promise<void>;

// What asks something of you is mailed at once; the rest waits a while to come in one email.
const AT_ONCE: SettingKind[] = ["assigned", "mentioned", "today"];
const BUNDLED_FOR = 15 * 60 * 1000;

export function createNotifier(
  inbox: Pick<InboxRepository, "add" | "nextEmails">,
  access: Pick<TaskAccessRepository, "visible">,
  people: Pick<NotificationPeople, "of">,
): Notify {
  async function emailTimes(userIds: string[], kind: SettingKind) {
    const now = new Date();
    if (AT_ONCE.includes(kind)) {
      return new Map(userIds.map((id) => [id, now]));
    }
    const later = new Date(now.getTime() + BUNDLED_FOR);
    const next = await inbox.nextEmails(userIds, later);
    return new Map(userIds.map((id) => [id, next.get(id) ?? later]));
  }

  return async (userIds, event) => {
    const others = [...new Set(userIds)].filter((id) => id !== event.actorId);
    const seen = await Promise.all(
      others.map(async (id) => (await access.visible(id, [event.taskId])).has(event.taskId)),
    );
    const told = (await people.of(others.filter((_, index) => seen[index]))).map((person) => ({
      userId: person.id,
      ...person.channels(person.settings.channels[event.kind]),
    }));
    const mailed = told.filter(({ email }) => email).map(({ userId }) => userId);
    const times = await emailTimes(mailed, event.kind);
    await inbox.add(
      told
        .filter(({ app, email }) => app || email)
        .map(({ userId, app }) => ({ userId, inApp: app, emailAt: times.get(userId) ?? null })),
      event,
    );
  };
}
