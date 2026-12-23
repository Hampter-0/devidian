import type { ReminderMoment, SessionUser, TaskReminders } from "@devidian/shared";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { NotificationSettingsService } from "./notification-settings.service.js";
import type { RemindersRepository } from "./reminders.repository.js";

// When the actor gets reminded of one task; undefined when they can't open it.
export interface TaskRemindersService {
  get: (actor: SessionUser, taskId: string) => Promise<TaskReminders | undefined>;
  set: (
    actor: SessionUser,
    taskId: string,
    moments: ReminderMoment[],
  ) => Promise<TaskReminders | undefined>;
  reset: (actor: SessionUser, taskId: string) => Promise<TaskReminders | undefined>;
}

export function createTaskRemindersService(
  reminders: RemindersRepository,
  settings: Pick<NotificationSettingsService, "get">,
  access: Pick<TaskAccessRepository, "visible">,
): TaskRemindersService {
  async function read(actor: SessionUser, taskId: string): Promise<TaskReminders> {
    const { settings: usual, mail } = await settings.get(actor);
    const base = { time: usual.reminderTime, mail: mail && usual.email };
    const own = await reminders.find(actor.id, taskId);
    if (own) {
      return { ...base, moments: own, own: true };
    }
    // The usual moments are only for tasks that are yours.
    if (await reminders.isAssigned(actor.id, taskId)) {
      return { ...base, moments: usual.reminders, own: false };
    }
    return { ...base, moments: [], own: false };
  }

  async function onVisible(actor: SessionUser, taskId: string, save: () => Promise<void>) {
    if (!(await access.visible(actor.id, [taskId])).has(taskId)) {
      return undefined;
    }
    await save();
    return read(actor, taskId);
  }

  return {
    get: (actor, taskId) => onVisible(actor, taskId, () => Promise.resolve()),
    set: (actor, taskId, moments) =>
      onVisible(actor, taskId, () => reminders.set(actor.id, taskId, moments)),
    reset: (actor, taskId) => onVisible(actor, taskId, () => reminders.reset(actor.id, taskId)),
  };
}
