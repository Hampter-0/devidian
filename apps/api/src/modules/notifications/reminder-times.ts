import { shiftDay, type ReminderMoment } from "@devidian/shared";
import { momentIn } from "./clock.js";

export interface DueTask {
  dueDate: string;
  dueTime: string | null;
}

interface PersonalClock {
  timezone: string | null;
  // When reminders that count in days come.
  time: string;
}

const HOUR = 60 * 60 * 1000;

function signed({ amount, after }: ReminderMoment) {
  if (after) {
    return amount;
  }
  return -amount;
}

export function daysFromDue(moment: ReminderMoment) {
  if (moment.unit === "weeks") {
    return signed(moment) * 7;
  }
  if (moment.unit === "days") {
    return signed(moment);
  }
  return Math.ceil(signed(moment) / 24);
}

// When to remind someone; undefined for hours before a task that has no time.
export function reminderAt(
  moment: ReminderMoment,
  due: DueTask,
  { timezone, time }: PersonalClock,
) {
  if (moment.unit !== "hours") {
    const day = shiftDay(due.dueDate, daysFromDue(moment)) ?? due.dueDate;
    return momentIn(timezone, day, time);
  }
  if (due.dueTime === null) {
    return undefined;
  }
  const dueAt = momentIn(timezone, due.dueDate, due.dueTime);
  return new Date(dueAt.getTime() + signed(moment) * HOUR);
}
