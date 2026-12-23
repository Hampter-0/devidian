import { clockIn } from "../notifications/clock.js";
import type { NotificationPeople, NotifiedPerson } from "../notifications/notification-people.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { DailyTasksRepository } from "./daily-tasks.repository.js";
import type { Recipient } from "./inbox.repository.js";

export interface DailyTasksService {
  // Gives everyone whose morning it is a list of what is due; doing it again changes nothing.
  run: (now?: Date) => Promise<void>;
}

// By the clock of the person. After the morning a list would come too late to plan with, and a
// task that gets today's date then would still set one off.
const MORNING = { from: 7, until: 12 };

function whereTo(person: NotifiedPerson, now: Date) {
  const { app, email } = person.channels(person.settings.channels.today);
  if (email) {
    return { userId: person.id, inApp: app, emailAt: now };
  }
  return { userId: person.id, inApp: app, emailAt: null };
}

export function createDailyTasksService(
  daily: DailyTasksRepository,
  access: Pick<TaskAccessRepository, "visible">,
  people: Pick<NotificationPeople, "all">,
): DailyTasksService {
  async function give(day: string, recipients: Recipient[]) {
    const due = await daily.due(
      recipients.map(({ userId }) => userId),
      day,
    );
    for (const recipient of recipients) {
      const taskIds = due
        .filter(({ userId }) => userId === recipient.userId)
        .map(({ taskId }) => taskId);
      const visible = await access.visible(recipient.userId, taskIds);
      const shown = taskIds.filter((id) => visible.has(id));
      if (shown.length > 0) {
        await daily.add(recipient, day, shown);
      }
    }
  }

  return {
    run: async (now = new Date()) => {
      const awake = (await people.all())
        .filter(({ role }) => role !== "guest")
        .map((person) => ({ ...clockIn(person.timezone, now), recipient: whereTo(person, now) }))
        .filter(({ hour }) => hour >= MORNING.from && hour < MORNING.until)
        .filter(({ recipient }) => recipient.inApp || recipient.emailAt);
      for (const day of new Set(awake.map((one) => one.day))) {
        await give(
          day,
          awake.filter((one) => one.day === day).map(({ recipient }) => recipient),
        );
      }
    },
  };
}
