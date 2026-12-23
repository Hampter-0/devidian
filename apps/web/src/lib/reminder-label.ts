import type { ReminderMoment } from "@devidian/shared";

type Moment = Pick<ReminderMoment, "amount" | "unit" | "after">;

const NAMES: Record<ReminderMoment["unit"], string> = { hours: "hour", days: "day", weeks: "week" };

export function reminderLabel({ amount, unit, after }: Moment) {
  if (amount === 0 && unit === "hours") {
    return "At the due time";
  }
  if (amount === 0) {
    return "On the due date";
  }
  let name = NAMES[unit];
  if (amount > 1) {
    name += "s";
  }
  if (after) {
    return `${String(amount)} ${name} overdue`;
  }
  return `${String(amount)} ${name} before`;
}

const HOURS: Record<ReminderMoment["unit"], number> = { hours: 1, days: 24, weeks: 168 };

// Earliest first.
export function inOrder(moments: ReminderMoment[]) {
  const offset = ({ amount, unit, after }: ReminderMoment) => {
    if (after) {
      return amount * HOURS[unit];
    }
    return -amount * HOURS[unit];
  };
  return moments.toSorted((one, other) => offset(one) - offset(other));
}
