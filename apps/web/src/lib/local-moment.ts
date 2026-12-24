import { toIsoDate } from "./iso-date.js";

export function localMoment(now = new Date()) {
  const clock = [now.getHours(), now.getMinutes()].map((part) => String(part).padStart(2, "0"));
  return { day: toIsoDate(now), time: clock.join(":") };
}
