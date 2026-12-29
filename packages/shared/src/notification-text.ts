import type { InboxSprint, NotificationKind } from "./inbox.js";
import type { SettingKind } from "./notification-settings.js";

// To put after "emails about".
export const NOTIFICATION_TOPICS: Record<NotificationKind, string> = {
  assigned: "tasks you get",
  mentioned: "mentions",
  commented: "comments",
  attached: "added files",
  added: "tasks you are added to",
  due: "changed due dates",
  completed: "completed tasks",
  unblocked: "tasks that can start",
  field: "changed fields",
  shared: "what is shared with you",
  today: "your tasks for today",
  reminder: "reminders",
  sprint: "sprints that end",
  meeting: "meetings",
  chat: "direct messages and replies in threads",
  decision: "decisions",
};

type FormatDay = (isoDate: string) => string;

const MEETING_NEWS: Record<string, string> = {
  invited: "invited you to this meeting",
  changed: "changed this meeting",
  cancelled: "called off this meeting",
};

const DECISION_NEWS: Record<string, string> = {
  asked: "asks what you think",
  decided: "made this decision",
};

const ACTIONS: Record<SettingKind, (text: string, formatDay: FormatDay) => string> = {
  assigned: () => "assigned this task to you",
  mentioned: () => "mentioned you",
  commented: () => "commented",
  attached: () => "added a file",
  added: () => "added you to this task",
  due: (date, formatDay) => {
    if (date === "") {
      return "removed the due date";
    }
    return `changed the due date to ${formatDay(date)}`;
  },
  completed: () => "completed this task",
  unblocked: () => "finished what this task was waiting for",
  field: (name) => `changed ${name}`,
  shared: (what) => `shared this ${what} with you`,
  today: () => "",
  sprint: () => "",
  meeting: (news) => MEETING_NEWS[news] ?? "changed this meeting",
  chat: () => "wrote",
  decision: (news) => DECISION_NEWS[news] ?? "changed this decision",
};

// What someone did, to put after their name.
export function notificationAction(kind: SettingKind, text: string, formatDay: FormatDay) {
  return ACTIONS[kind](text, formatDay);
}

interface Due {
  dueDate: string | null;
  dueTime: string | null;
}

export function reminderAction({ dueDate, dueTime }: Due, formatDay: FormatDay) {
  if (!dueDate) {
    return "Reminder";
  }
  return `Reminder: due ${formatDay(dueDate)} ${dueTime ?? ""}`.trim();
}

function openCount(openTasks: number) {
  if (openTasks === 0) {
    return "nothing left to do";
  }
  if (openTasks === 1) {
    return "1 open task";
  }
  return `${String(openTasks)} open tasks`;
}

export function sprintAction(
  { state, endDate, openTasks }: Pick<InboxSprint, "state" | "endDate" | "openTasks">,
  today: string,
  formatDay: FormatDay,
) {
  if (state === "completed" || !endDate) {
    return "This sprint is completed";
  }
  const day = formatDay(endDate).replace(/^(Today|Tomorrow)$/, (word) => word.toLowerCase());
  let when = `Ends ${day}`;
  if (endDate < today) {
    when = "Ran past its last day";
  }
  return `${when}, ${openCount(openTasks)}`;
}
