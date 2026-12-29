import {
  notificationAction,
  reminderAction,
  sprintAction,
  type InboxNotification,
} from "@devidian/shared";
import { dueLabel, plainDate } from "../../lib/due-date.js";

export function notificationText(
  { kind, text, actor, task, sprint }: InboxNotification,
  today: string,
) {
  const formatDay = (day: string) => dueLabel(day, today);
  if (sprint) {
    return sprintAction(sprint, today, formatDay);
  }
  if (kind === "reminder") {
    return reminderAction(task ?? { dueDate: null, dueTime: null }, formatDay);
  }
  return `${actor?.name ?? "Someone"} ${notificationAction(kind, text, formatDay)}`;
}

export function notificationTitle(
  { task, vaultItem, sprint, meeting, chat, decision, day }: InboxNotification,
  today: string,
) {
  if (task) {
    return task.title;
  }
  if (vaultItem) {
    return vaultItem.name;
  }
  if (chat) {
    return chat.name;
  }
  if (decision) {
    return decision.question;
  }
  if (meeting) {
    return `${meeting.title} in ${meeting.projectName}`;
  }
  if (sprint) {
    return `${sprint.name} in ${sprint.projectName}`;
  }
  if (!day || day === today) {
    return "Your tasks for today";
  }
  return `Your tasks for ${plainDate(day, today)}`;
}
