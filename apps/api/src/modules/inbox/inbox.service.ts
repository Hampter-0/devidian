import type {
  ChangeNotificationsInput,
  InboxPage,
  InboxQuery,
  SessionUser,
  Unread,
} from "@devidian/shared";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import { taskIdsOf, toNotification } from "./inbox-rows.js";
import type { InboxRepository } from "./inbox.repository.js";

export interface InboxService {
  list: (actor: SessionUser, query: InboxQuery) => Promise<InboxPage>;
  unread: (actor: SessionUser) => Promise<Unread>;
  change: (actor: SessionUser, input: ChangeNotificationsInput) => Promise<void>;
  archiveAll: (actor: SessionUser) => Promise<string[]>;
}

// Notifications about a task you can no longer open stay hidden.
export function createInboxService(
  inbox: InboxRepository,
  access: Pick<TaskAccessRepository, "visible">,
): InboxService {
  return {
    list: async (actor, query) => {
      const rows = await inbox.list(actor.id, query, query.limit + 1);
      const shown = rows.slice(0, query.limit);
      const visible = await access.visible(actor.id, [...new Set(shown.flatMap(taskIdsOf))]);
      const tasks = await inbox.tasks([...visible]);
      const items = shown
        .map((row) => toNotification(row, tasks))
        .filter(({ kind, task }) => kind === "today" || task !== null);
      return { items, more: rows.length > query.limit };
    },
    unread: async (actor) => {
      const [rows, latest] = await Promise.all([inbox.unread(actor.id), inbox.latest(actor.id)]);
      const visible = await access.visible(
        actor.id,
        rows.flatMap(({ taskId }) => taskId ?? []),
      );
      const count = rows
        .filter(({ taskId }) => taskId === null || visible.has(taskId))
        .reduce((sum, { total }) => sum + total, 0);
      return { count, latest: latest?.toISOString() ?? null };
    },
    change: (actor, { ids, ...changes }) => inbox.change(actor.id, ids, changes),
    archiveAll: (actor) => inbox.archiveAll(actor.id),
  };
}
