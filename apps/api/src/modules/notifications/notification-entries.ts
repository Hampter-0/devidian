import {
  NOTIFICATION_TOPICS,
  notificationAction,
  reminderAction,
  shiftDay,
  taskRef,
  type InboxTask,
  type NotificationKind,
} from "@devidian/shared";
import type { NotificationEntry } from "../email/templates/notifications.js";
import type { NotificationRow } from "../inbox/inbox-rows.js";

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

export function entryMaker(appUrl: string, today: string, tasks: Map<string, InboxTask>) {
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

  // Nothing for a task that is gone, or for a reminder of one that is done.
  return ({ item, comment, actor }: NotificationRow): NotificationEntry[] => {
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
