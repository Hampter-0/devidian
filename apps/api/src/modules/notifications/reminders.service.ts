import { shiftDay, type ReminderMoment } from "@devidian/shared";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import { clockIn } from "./clock.js";
import { deliveryOf, goesSomewhere } from "./delivery.js";
import type { NotificationPeople, NotifiedPerson } from "./notification-people.js";
import type { SprintReminders } from "./sprint-reminders.js";
import { daysFromDue, reminderAt } from "./reminder-times.js";
import type { NewReminder, RemindersRepository, ReminderTask } from "./reminders.repository.js";

export interface RemindersService {
  // Gives the reminders whose moment came since the last time.
  run: (now?: Date) => Promise<void>;
}

const DAY = 24 * 60 * 60 * 1000;

interface Planned extends ReminderTask {
  moments: ReminderMoment[];
}

type TaskReminder = NewReminder & { about: { taskId: string } };

const keyOf = ({ userId, taskId }: ReminderTask) => `${userId} ${taskId}`;

export function createRemindersService(
  reminders: RemindersRepository,
  people: NotificationPeople,
  access: Pick<TaskAccessRepository, "visible">,
  sprintReminders: SprintReminders,
): RemindersService {
  async function planned(everyone: Map<string, NotifiedPerson>, now: Date): Promise<Planned[]> {
    const days = [...everyone.values()].flatMap(({ settings }) =>
      settings.reminders.map(daysFromDue),
    );
    // A day extra on both sides, as it isn't the same day everywhere.
    const today = clockIn("UTC", now).day;
    const from = shiftDay(today, -Math.max(0, ...days) - 2) ?? today;
    const to = shiftDay(today, -Math.min(0, ...days) + 2) ?? today;
    const own = await reminders.own();
    const chosen = new Set(own.map(keyOf));
    const usual = (await reminders.assigned(from, to))
      .filter((item) => !chosen.has(keyOf(item)))
      .map((item) => ({
        ...item,
        moments: everyone.get(item.userId)?.settings.reminders ?? [],
      }));
    return [...own, ...usual];
  }

  // What came at once, after the server was off for a while, is one reminder.
  function reminderFor(item: Planned, person: NotifiedPerson, since: Date, now: Date) {
    const clock = { timezone: person.timezone, time: person.settings.reminderTime };
    const come = item.moments.filter((moment) => {
      const at = reminderAt(moment, item, clock);
      return at !== undefined && at > since && at <= now;
    });
    const channels = person.channels({
      app: come.some((moment) => moment.app),
      email: come.some((moment) => moment.email),
      push: come.some((moment) => moment.push),
    });
    const delivery = deliveryOf(channels, now);
    if (!goesSomewhere(delivery)) {
      return [];
    }
    return [{ about: { taskId: item.taskId }, userId: person.id, ...delivery }];
  }

  async function onlyVisible(found: TaskReminder[]) {
    const shown: TaskReminder[] = [];
    for (const userId of new Set(found.map((reminder) => reminder.userId))) {
      const mine = found.filter((reminder) => reminder.userId === userId);
      const visible = await access.visible(
        userId,
        mine.map(({ about }) => about.taskId),
      );
      shown.push(...mine.filter(({ about }) => visible.has(about.taskId)));
    }
    return shown;
  }

  return {
    run: async (now = new Date()) => {
      const last = await reminders.ranUntil();
      if (!last) {
        await reminders.finish(last, now, []);
        return;
      }
      // Older ones are no use anymore.
      const since = new Date(Math.max(last.getTime(), now.getTime() - DAY));
      const everyone = new Map((await people.all()).map((person) => [person.id, person]));
      const found = (await planned(everyone, now)).flatMap((item) => {
        const person = everyone.get(item.userId);
        if (!person) {
          return [];
        }
        return reminderFor(item, person, since, now);
      });
      const ending = await sprintReminders(everyone, since, now);
      await reminders.finish(last, now, [...(await onlyVisible(found)), ...ending]);
    },
  };
}
