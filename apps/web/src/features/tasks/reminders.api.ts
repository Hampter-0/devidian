import { taskRemindersSchema, type ReminderMoment } from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";

async function request(taskId: string, method: string, body?: unknown) {
  const response = await apiFetch(`/api/tasks/${taskId}/reminders`, method, body);
  return taskRemindersSchema.parse(await response.json());
}

export const getReminders = (taskId: string) => request(taskId, "GET");

export const setReminders = (taskId: string, moments: ReminderMoment[]) =>
  request(taskId, "PUT", { moments });

export const resetReminders = (taskId: string) => request(taskId, "DELETE");
