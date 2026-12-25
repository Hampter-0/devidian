import type {
  ChangeNotificationsInput,
  InboxPage,
  InboxQuery,
  SessionUser,
  Unread,
} from "@devidian/shared";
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

// Notifications about something you can no longer open stay hidden.
export function createInboxService(
  inbox: InboxRepository,
  access: Pick<TaskAccessRepository, "visible">,
  vaultAccess: VaultAccess,
  sprints: Pick<SprintEndsRepository, "visible">,
): InboxService {
  return {
    list: async (actor, query) => {
      const rows = await inbox.list(actor.id, query, query.limit + 1);
      const shown = rows.slice(0, query.limit);
      const [visible, vaultItems, seenSprints] = await Promise.all([
        access.visible(actor.id, [...new Set(shown.flatMap(taskIdsOf))]),
        vaultAccess.visible(
          actor.id,
          shown.flatMap(({ item }) => vaultRefsOf(item)),
        ),
        sprints.visible(
          actor.id,
          shown.flatMap(({ item }) => item.sprintId ?? []),
        ),
      ]);
      const tasks = await inbox.tasks([...visible]);
      const items = shown
        .map((row) => toNotification(row, tasks, vaultItems, seenSprints))
        .filter(
          ({ kind, task, vaultItem, sprint }) =>
            kind === "today" || (task ?? vaultItem ?? sprint) !== null,
        );
      return { items, more: rows.length > query.limit };
    },
    unread: async (actor) => {
      const [rows, latest] = await Promise.all([inbox.unread(actor.id), inbox.latest(actor.id)]);
      const [visible, vaultItems, seenSprints] = await Promise.all([
        access.visible(
          actor.id,
          rows.flatMap(({ taskId }) => taskId ?? []),
        ),
        vaultAccess.visible(actor.id, rows.flatMap(vaultRefsOf)),
        sprints.visible(
          actor.id,
          rows.flatMap(({ sprintId }) => sprintId ?? []),
        ),
      ]);
      const count = rows
        .filter((row) => {
          if (row.vaultId) {
            return vaultItemOf(row, vaultItems) !== null;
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
