const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["day", 86_400],
  ["hour", 3600],
  ["minute", 60],
];

const format = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

// "5 days ago", or "Just now" within the first minute.
export function timeAgo(timestamp: string, now = Date.now()) {
  const seconds = Math.round((now - new Date(timestamp).getTime()) / 1000);
  const unit = UNITS.find(([, size]) => seconds >= size);
  if (!unit) {
    return "Just now";
  }
  const [name, size] = unit;
  return format.format(-Math.floor(seconds / size), name);
}
