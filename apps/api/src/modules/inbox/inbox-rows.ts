import {
  desc,
  inArray,
  eq,
  notification,
  project,
  sql,
  task,
  taskStory,
  user,
  type Database,
  type SQL,
} from "@devidian/db";
import type { InboxNotification, InboxSort, InboxTask } from "@devidian/shared";
import { linkColumns, toLink } from "../tasks/task-extras.js";

export type NotificationRow = Awaited<ReturnType<typeof selectRows>>[number];

const kindRank = sql`case
  when ${notification.kind} in ('mentioned', 'assigned') then 0
  when ${notification.kind} in ('today', 'reminder', 'unblocked', 'due') then 1
  else 2 end`;

// Relevance puts what you haven't read first, and there what asks something of you.
function orderOf(sort: InboxSort) {
  const newest = [desc(notification.createdAt), desc(notification.id)];
  if (sort === "newest") {
    return newest;
  }
  return [sql`${notification.readAt} is not null`, kindRank, ...newest];
}

export function selectRows(db: Database, where: SQL | undefined, sort: InboxSort, limit: number) {
  return db
    .select({
      item: notification,
      comment: taskStory.text,
      actor: { id: user.id, name: user.name, image: user.image },
    })
    .from(notification)
    .leftJoin(taskStory, eq(taskStory.id, notification.storyId))
    .leftJoin(user, eq(user.id, notification.actorId))
    .where(where)
    .orderBy(...orderOf(sort))
    .limit(limit);
}

export function taskIdsOf({ item }: NotificationRow) {
  return [item.taskId ?? [], item.dayTaskIds ?? []].flat();
}

export async function inboxTasks(db: Database, ids: string[]) {
  if (ids.length === 0) {
    return new Map<string, InboxTask>();
  }
  const rows = await db
    .select({ ...linkColumns, dueDate: task.dueDate, dueTime: task.dueTime })
    .from(task)
    .innerJoin(project, eq(project.id, task.projectId))
    .where(inArray(task.id, ids));
  return new Map(
    rows.map(({ dueDate, dueTime, ...link }) => [link.id, { ...toLink(link), dueDate, dueTime }]),
  );
}

export function toNotification(
  { item, comment, actor }: NotificationRow,
  tasks: Map<string, InboxTask>,
): InboxNotification {
  return {
    id: item.id,
    kind: item.kind,
    task: tasks.get(item.taskId ?? "") ?? null,
    actor,
    text: comment ?? item.text,
    storyId: item.storyId,
    day: item.day,
    tasks: (item.dayTaskIds ?? []).flatMap((id) => tasks.get(id) ?? []),
    createdAt: item.createdAt.toISOString(),
    read: item.readAt !== null,
    archived: item.archivedAt !== null,
    bookmarked: item.bookmarked,
  };
}
