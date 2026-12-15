const DAY_MS = 24 * 60 * 60 * 1000;
const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

// Sessions only record activity about once a day, so days are as precise as it gets.
export function lastActive(iso: string, now = new Date()) {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const daysAgo = Math.max(0, Math.ceil((startOfToday - new Date(iso).getTime()) / DAY_MS));
  return `Active ${relative.format(-daysAgo, "day")}`;
}
