import type { InboxNotification } from "@devidian/shared";
import { dueLabel, plainDate } from "../../lib/due-date.js";

function due(date: string, today: string) {
  if (date === "") {
    return "removed the due date";
  }
  return `changed the due date to ${dueLabel(date, today)}`;
}

const TEXTS: Record<InboxNotification["kind"], (text: string, today: string) => string> = {
  assigned: () => "assigned this task to you",
  mentioned: () => "mentioned you",
  commented: () => "commented",
  added: () => "added you to this task",
  due,
  completed: () => "completed this task",
  unblocked: () => "finished what this task was waiting for",
  field: (name) => `changed ${name}`,
  today: () => "",
};

export function notificationText({ kind, text, actor }: InboxNotification, today: string) {
  return `${actor?.name ?? "Someone"} ${TEXTS[kind](text, today)}`;
}

export function notificationTitle({ task, day }: InboxNotification, today: string) {
  if (task) {
    return task.title;
  }
  if (!day || day === today) {
    return "Your tasks for today";
  }
  return `Your tasks for ${plainDate(day, today)}`;
}
