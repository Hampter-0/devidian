import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { InboxRepository, NewNotification } from "./inbox.repository.js";

// Tells these people about something, except who did it and who can't open the task.
export type Notify = (userIds: string[], event: NewNotification) => Promise<void>;

export function createNotifier(
  inbox: Pick<InboxRepository, "add">,
  access: Pick<TaskAccessRepository, "visible">,
): Notify {
  return async (userIds, event) => {
    const others = [...new Set(userIds)].filter((id) => id !== event.actorId);
    const seen = await Promise.all(
      others.map(async (id) => (await access.visible(id, [event.taskId])).has(event.taskId)),
    );
    await inbox.add(
      others.filter((_, index) => seen[index]),
      event,
    );
  };
}
