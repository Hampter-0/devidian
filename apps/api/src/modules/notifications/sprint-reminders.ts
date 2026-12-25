import { shiftDay, type ReminderMoment } from "@devidian/shared";
import type { SprintEndsRepository } from "../sprints/sprint-ends.repository.js";
import { clockIn } from "./clock.js";
import type { NotifiedPerson } from "./notification-people.js";
import { reminderAt } from "./reminder-times.js";
import type { NewReminder } from "./reminders.repository.js";

// Tells everyone in a project that its sprint ends, for the moments between these two.
export type SprintReminders = (
  everyone: Map<string, NotifiedPerson>,
  since: Date,
  now: Date,
) => Promise<NewReminder[]>;

const before = { amount: 1, after: false, app: true, email: true };
const MOMENTS: ReminderMoment[] = [
  { ...before, unit: "weeks" },
  { ...before, unit: "days" },
];
// A week and the last day itself, with a day extra on both sides for other time zones.
const SOONEST = -1;
const LATEST = 9;

export function createSprintReminders(
  sprints: Pick<SprintEndsRepository, "ending">,
): SprintReminders {
  return async (everyone, since, now) => {
    const { day } = clockIn("UTC", now);
    const from = shiftDay(day, SOONEST) ?? day;
    const to = shiftDay(day, LATEST) ?? day;
    return (await sprints.ending(from, to)).flatMap(({ sprintId, userId, endDate }) => {
      const person = everyone.get(userId);
      if (!person || person.role === "guest") {
        return [];
      }
      const clock = { timezone: person.timezone, time: person.settings.reminderTime };
      const isNow = MOMENTS.some((moment) => {
        const at = reminderAt(moment, { dueDate: endDate, dueTime: null }, clock);
        return at !== undefined && at > since && at <= now;
      });
      const { app, email } = person.channels(person.settings.channels.sprint);
      if (!isNow || (!app && !email)) {
        return [];
      }
      let emailAt: Date | null = null;
      if (email) {
        emailAt = now;
      }
      return [{ about: { sprintId }, userId, inApp: app, emailAt }];
    });
  };
}
