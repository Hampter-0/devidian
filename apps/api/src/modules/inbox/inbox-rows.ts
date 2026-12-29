import {
  chatFile,
  chatMessage,
  desc,
  inArray,
  eq,
  noteComment,
  notification,
  poll,
  project,
  sql,
  task,
  taskAttachment,
  taskStory,
  user,
  type Database,
  type SQL,
} from "@devidian/db";
import type {
  InboxChat,
  InboxDecision,
  InboxMeeting,
  InboxNotification,
  InboxSort,
  InboxSprint,
  InboxTask,
  InboxVaultItem,
} from "@devidian/shared";
import type { Room } from "../chat/chat-rooms.js";
import { refKey, type VaultRef } from "../vault/vault-access.js";
import { linkColumns, toLink } from "../tasks/task-extras.js";

export type NotificationRow = Awaited<ReturnType<typeof selectRows>>[number];

const kindRank = sql`case
  when ${notification.kind} in ('mentioned', 'assigned') then 0
  when ${notification.kind} in ('today', 'reminder', 'unblocked', 'due', 'shared', 'sprint', 'meeting', 'chat', 'decision') then 1
  else 2 end`;

// Relevance puts what you haven't read first, and there what asks something of you.
function orderOf(sort: InboxSort) {
  const newest = [desc(notification.createdAt), desc(notification.id)];
  if (sort === "newest") {
    return newest;
  }
  return [sql`${notification.readAt} is not null`, kindRank, ...newest];
}

// A comment can be only files or a poll, which then speak for it.
const commentText = sql<string | null>`case
  when ${notification.noteCommentId} is not null then ${noteComment.text}
  when ${chatMessage.text} <> '' then ${chatMessage.text}
  when ${chatMessage.id} is not null then coalesce(
    (
      select ${poll.question} from ${poll}
      where ${poll.chatMessageId} = ${chatMessage.id}
    ),
    (
      select string_agg(${chatFile.name}, ', ' order by ${chatFile.createdAt})
      from ${chatFile} where ${chatFile.messageId} = ${chatMessage.id}
    )
  )
  when ${taskStory.text} <> '' then ${taskStory.text}
  else (
    select string_agg(${taskAttachment.name}, ', ' order by ${taskAttachment.createdAt})
    from ${taskAttachment} where ${taskAttachment.storyId} = ${taskStory.id}
  ) end`;

export function selectRows(db: Database, where: SQL | undefined, sort: InboxSort, limit: number) {
  return db
    .select({
      item: notification,
      comment: commentText,
      threadId: chatMessage.parentId,
      actor: { id: user.id, name: user.name, image: user.image },
    })
    .from(notification)
    .leftJoin(taskStory, eq(taskStory.id, notification.storyId))
    .leftJoin(noteComment, eq(noteComment.id, notification.noteCommentId))
    .leftJoin(chatMessage, eq(chatMessage.id, notification.chatMessageId))
    .leftJoin(user, eq(user.id, notification.actorId))
    .where(where)
    .orderBy(...orderOf(sort))
    .limit(limit);
}

export function taskIdsOf({ item }: NotificationRow) {
  return [item.taskId ?? [], item.dayTaskIds ?? []].flat();
}

type VaultColumns = Pick<NotificationRow["item"], "vaultId" | "folderId" | "noteId">;

export function vaultRefsOf({ vaultId, folderId, noteId }: VaultColumns): VaultRef[] {
  if (!vaultId) {
    return [];
  }
  return [{ vaultId, folderId, noteId }];
}

// What a notification is about, when they can still open it.
export function vaultItemOf(item: VaultColumns, vaultItems: Map<string, InboxVaultItem>) {
  const [ref] = vaultRefsOf(item);
  return (ref && vaultItems.get(refKey(ref))) ?? null;
}

export function chatOf(
  { item, threadId }: NotificationRow,
  chats: Map<string, Room>,
): InboxChat | null {
  const room = chats.get(item.chatRoomId ?? "");
  if (!room || !item.chatMessageId) {
    return null;
  }
  const { id: roomId, name, kind } = room;
  return { roomId, name, direct: kind === "direct", messageId: item.chatMessageId, threadId };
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
  row: NotificationRow,
  tasks: Map<string, InboxTask>,
  vaultItems: Map<string, InboxVaultItem>,
  sprints: Map<string, InboxSprint>,
  meetings: Map<string, InboxMeeting>,
  chats: Map<string, Room>,
  decisions: Map<string, InboxDecision>,
): InboxNotification {
  const { item, comment, actor } = row;
  return {
    id: item.id,
    kind: item.kind,
    task: tasks.get(item.taskId ?? "") ?? null,
    vaultItem: vaultItemOf(item, vaultItems),
    sprint: sprints.get(item.sprintId ?? "") ?? null,
    meeting: meetings.get(item.meetingId ?? "") ?? null,
    chat: chatOf(row, chats),
    decision: decisions.get(item.pollId ?? "") ?? null,
    actor,
    text: comment ?? item.text,
    storyId: item.storyId,
    noteCommentId: item.noteCommentId,
    day: item.day,
    tasks: (item.dayTaskIds ?? []).flatMap((id) => tasks.get(id) ?? []),
    createdAt: item.createdAt.toISOString(),
    read: item.readAt !== null,
    archived: item.archivedAt !== null,
    bookmarked: item.bookmarked,
  };
}
