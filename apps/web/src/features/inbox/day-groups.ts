import type { InboxNotification } from "@devidian/shared";
import { addDays, toIsoDate } from "../../lib/iso-date.js";

export interface DayGroup {
  label: string;
  items: InboxNotification[];
}

function labelOf(createdAt: string, today: string) {
  const day = toIsoDate(new Date(createdAt));
  if (day >= today) {
    return "Today";
  }
  if (day === addDays(today, -1)) {
    return "Yesterday";
  }
  if (day >= addDays(today, -7)) {
    return "Past 7 days";
  }
  if (day >= addDays(today, -30)) {
    return "Past 30 days";
  }
  return "Earlier";
}

// Notifications that are in order already, under a heading for how long ago they came.
export function groupByDay(items: InboxNotification[], today: string) {
  const groups: DayGroup[] = [];
  for (const item of items) {
    const label = labelOf(item.createdAt, today);
    const last = groups.at(-1);
    if (last?.label === label) {
      last.items.push(item);
      continue;
    }
    groups.push({ label, items: [item] });
  }
  return groups;
}
