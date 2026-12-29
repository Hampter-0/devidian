import type { PushMessage } from "@devidian/shared";
import type { NotificationEntry } from "../email/templates/notifications.js";
import type { WrittenNotification } from "../notifications/notification-content.js";

// After a quiet night one message says enough.
const MOST_AT_ONCE = 3;
const BODY_MAX = 300;

function bodyOf({ line, excerpt, tasks }: NotificationEntry) {
  const names = tasks?.map(({ title }) => title).join(", ");
  const text = [line, excerpt, names].filter(Boolean).join("\n");
  if (text.length <= BODY_MAX) {
    return text;
  }
  return `${text.slice(0, BODY_MAX).trimEnd()}…`;
}

function subjectOf({ item }: WrittenNotification) {
  const { taskId, noteId, folderId, vaultId, sprintId, meetingId, chatRoomId, pollId } = item;
  const about = [taskId, noteId, folderId, vaultId, sprintId, meetingId, chatRoomId, pollId];
  return about.find((id) => id !== null) ?? item.kind;
}

export function pushMessages(
  written: WrittenNotification[],
  { appUrl, workspace }: { appUrl: string; workspace: string },
): PushMessage[] {
  if (written.length > MOST_AT_ONCE) {
    const title = `${String(written.length)} updates`;
    return [{ title, body: workspace, path: "/inbox", tag: "inbox" }];
  }
  return written.flatMap((one) =>
    one.entries.map((entry) => ({
      title: entry.title,
      body: bodyOf(entry),
      path: entry.url.slice(appUrl.length),
      tag: subjectOf(one),
    })),
  );
}
