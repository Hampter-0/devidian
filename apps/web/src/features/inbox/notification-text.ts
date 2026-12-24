import { notificationAction, reminderAction, type InboxNotification } from "@devidian/shared";
import { dueLabel, plainDate } from "../../lib/due-date.js";

export function notificationText({ kind, text, actor, task }: InboxNotification, today: string) {
  const formatDay = (day: string) => dueLabel(day, today);
  if (kind === "reminder") {
    return reminderAction(task ?? { dueDate: null, dueTime: null }, formatDay);
  }
  return `${actor?.name ?? "Someone"} ${notificationAction(kind, text, formatDay)}`;
}

export function notificationTitle({ task, vaultItem, day }: InboxNotification, today: string) {
  if (task) {
    return task.title;
  }
  if (vaultItem) {
    return vaultItem.name;
  }
  if (!day || day === today) {
    return "Your tasks for today";
  }
  return `Your tasks for ${plainDate(day, today)}`;
}
