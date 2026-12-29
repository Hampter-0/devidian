import {
  NOTIFICATION_TOPICS,
  notificationAction,
  reminderAction,
  shiftDay,
  sprintAction,
  taskRef,
  type InboxDecision,
  type InboxMeeting,
  type InboxSprint,
  type InboxTask,
  type InboxVaultItem,
  type NotificationKind,
} from "@devidian/shared";
import type { NotificationEntry } from "../email/templates/notifications.js";
import type { Room } from "../chat/chat-rooms.js";
import { chatOf, vaultItemOf, type NotificationRow } from "../inbox/inbox-rows.js";

const EXCERPT = 400;

export const stopLabel = (kind: NotificationKind) =>
  `Stop emails about ${NOTIFICATION_TOPICS[kind]}`;

function dayFormatter(today: string) {
  const names = new Map([
    [shiftDay(today, -1), "yesterday"],
    [today, "today"],
    [shiftDay(today, 1), "tomorrow"],
  ]);
  const format = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  return (day: string) => names.get(day) ?? format.format(new Date(`${day}T00:00:00Z`));
}

// Comments are Markdown; an email shows only their words.
function plain(markdown: string) {
  const text = markdown
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\*\*|~~|`/g, "")
    .replace(/^(#{1,6}|>) /gm, "")
    .trim();
  if (text.length <= EXCERPT) {
    return text;
  }
  return `${text.slice(0, EXCERPT).trimEnd()}…`;
}

function dueLine({ dueDate, dueTime }: InboxTask, formatDay: (day: string) => string) {
  return `due ${formatDay(dueDate ?? "")} ${dueTime ?? ""}`.trim();
}

// Sends who belongs to the vault on to its own page.
function vaultUrl(appUrl: string, { vaultId, kind, id }: InboxVaultItem) {
  const url = `${appUrl}/vault/shared/${vaultId}`;
  if (kind === "note") {
    return `${url}?note=${id}`;
  }
  return url;
}

// What someone can still open of what their notifications are about.
interface Seen {
  tasks: Map<string, InboxTask>;
  vaultItems: Map<string, InboxVaultItem>;
  sprints: Map<string, InboxSprint>;
  meetings: Map<string, InboxMeeting>;
  chats: Map<string, Room>;
  decisions: Map<string, InboxDecision>;
}

export function entryMaker(appUrl: string, today: string, seen: Seen) {
  const { tasks, vaultItems, sprints, meetings, chats, decisions } = seen;
  const formatDay = dayFormatter(today);
  const urlOf = (task: InboxTask) => `${appUrl}/tasks/${taskRef(task.projectKey, task.number)}`;

  function dayEntry(ids: string[]): NotificationEntry[] {
    const open = ids.flatMap((id) => tasks.get(id) ?? []).filter((task) => !task.completed);
    if (open.length === 0) {
      return [];
    }
    return [
      {
        title: "Your tasks for today",
        line: "",
        url: `${appUrl}/my-tasks`,
        tasks: open.map((task) => ({
          title: task.title,
          line: dueLine(task, formatDay),
          url: urlOf(task),
        })),
      },
    ];
  }

  function vaultEntry({ item, comment, actor }: NotificationRow): NotificationEntry[] {
    const about = vaultItemOf(item, vaultItems);
    if (!about || item.kind === "reminder") {
      return [];
    }
    const action = notificationAction(item.kind, item.text, formatDay);
    const entry = { title: about.name, line: `${actor?.name ?? "Someone"} ${action}` };
    const url = vaultUrl(appUrl, about);
    if (comment === null || item.noteCommentId === null) {
      return [{ ...entry, url }];
    }
    return [{ ...entry, excerpt: plain(comment), url: `${url}#comment-${item.noteCommentId}` }];
  }

  function chatEntry(row: NotificationRow): NotificationEntry[] {
    const { item, comment, actor } = row;
    const chat = chatOf(row, chats);
    if (!chat || item.kind === "reminder") {
      return [];
    }
    const url = new URL(`${appUrl}/chat/${chat.roomId}`);
    url.searchParams.set("message", chat.messageId);
    if (chat.threadId) {
      url.searchParams.set("thread", chat.threadId);
    }
    const action = notificationAction(item.kind, item.text, formatDay);
    return [
      {
        title: chat.name,
        line: `${actor?.name ?? "Someone"} ${action}`,
        excerpt: plain(comment ?? ""),
        url: url.href,
      },
    ];
  }

  function decisionEntry({ item, actor }: NotificationRow): NotificationEntry[] {
    const about = decisions.get(item.pollId ?? "");
    if (!about || item.kind === "reminder") {
      return [];
    }
    const action = notificationAction(item.kind, item.text, formatDay);
    return [
      {
        title: about.question,
        line: `${actor?.name ?? "Someone"} ${action}`,
        url: `${appUrl}/projects/${about.projectKey}/decisions?decision=${about.id}`,
      },
    ];
  }

  function meetingEntry({ item, actor }: NotificationRow): NotificationEntry[] {
    const about = meetings.get(item.meetingId ?? "");
    if (!about) {
      return [];
    }
    return [
      {
        title: about.title,
        line: `${actor?.name ?? "Someone"} ${notificationAction("meeting", item.text, formatDay)}`,
        url: `${appUrl}/projects/${about.projectKey}/planning`,
      },
    ];
  }

  // Nothing for one that was completed before the email went out.
  function sprintEntry(id: string): NotificationEntry[] {
    const sprint = sprints.get(id);
    if (sprint?.state !== "active") {
      return [];
    }
    return [
      {
        title: `${sprint.name} in ${sprint.projectName}`,
        line: sprintAction(sprint, today, formatDay),
        url: `${appUrl}/projects/${sprint.projectKey}/sprints`,
      },
    ];
  }

  // Nothing for a task that is gone, or for a reminder of one that is done.
  return (row: NotificationRow): NotificationEntry[] => {
    const { item, comment, actor } = row;
    if (item.vaultId) {
      return vaultEntry(row);
    }
    if (item.chatRoomId) {
      return chatEntry(row);
    }
    if (item.pollId) {
      return decisionEntry(row);
    }
    if (item.kind === "meeting") {
      return meetingEntry(row);
    }
    if (item.sprintId) {
      return sprintEntry(item.sprintId);
    }
    if (item.kind === "today") {
      return dayEntry(item.dayTaskIds ?? []);
    }
    const task = tasks.get(item.taskId ?? "");
    if (!task || (item.kind === "reminder" && (task.completed || !task.dueDate))) {
      return [];
    }
    if (item.kind === "reminder") {
      return [{ title: task.title, line: reminderAction(task, formatDay), url: urlOf(task) }];
    }
    const action = notificationAction(item.kind, item.text, formatDay);
    const entry = { title: task.title, line: `${actor?.name ?? "Someone"} ${action}` };
    if (comment === null || item.storyId === null) {
      return [{ ...entry, url: urlOf(task) }];
    }
    const url = `${urlOf(task)}#comment-${item.storyId}`;
    return [{ ...entry, excerpt: plain(comment), url }];
  };
}
