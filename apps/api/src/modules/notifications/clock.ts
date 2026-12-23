// Swedish writes a moment as 2026-12-24 09:30:00. Without a time zone it is the server's.
function localTime(timezone: string | null, at: Date) {
  return at.toLocaleString("sv-SE", { timeZone: timezone ?? undefined });
}

export function clockIn(timezone: string | null, now: Date) {
  const local = localTime(timezone, now);
  return { day: local.slice(0, 10), time: local.slice(11, 16), hour: Number(local.slice(11, 13)) };
}

function offsetAt(timezone: string | null, at: number) {
  const local = localTime(timezone, new Date(at)).replace(" ", "T");
  return Date.parse(`${local}Z`) - Math.floor(at / 1000) * 1000;
}

// The moment it is that time on the clock there.
export function momentIn(timezone: string | null, day: string, time: string) {
  const asUtc = Date.parse(`${day}T${time}:00Z`);
  // The second look is for days on which the clock changes.
  const guess = asUtc - offsetAt(timezone, asUtc);
  return new Date(asUtc - offsetAt(timezone, guess));
}
