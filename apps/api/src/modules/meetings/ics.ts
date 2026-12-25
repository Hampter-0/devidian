import { type Repeat } from "@devidian/shared";
import { momentIn } from "../notifications/clock.js";
import { timezoneLines } from "./ics-timezone.js";
import type { MeetingTimes } from "./occurrences.js";

export interface IcsMeeting extends MeetingTimes {
  title: string;
  description: string;
  location: string;
  sequence: number;
  updatedAt: Date;
  url: string;
}

export interface IcsTask {
  id: string;
  title: string;
  dueDate: string;
  updatedAt: Date;
  url: string;
}

interface Party {
  organizer: { name: string; email: string };
  attendee: { name: string; email: string };
}

const WEEKDAYS = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
const LONGEST = 74;

const escaped = (text: string) =>
  text.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/[,;]/g, "\\$&");
// In a parameter there is no way to write a quote.
const quoted = (text: string) => `"${text.replace(/["\r\n]/g, "'")}"`;
const utc = (at: Date) => `${at.toISOString().slice(0, 19).replace(/[-:]/g, "")}Z`;
const compact = (day: string) => day.replaceAll("-", "");
const local = (day: string, time: string) => `${compact(day)}T${time.replace(":", "")}00`;

// Lines go on after 75 bytes, with a space in front.
function folded(line: string) {
  const parts: string[] = [];
  let part = "";
  for (const char of line) {
    if (Buffer.byteLength(part + char) > LONGEST) {
      parts.push(part);
      part = "";
    }
    part += char;
  }
  return [...parts, part].join("\r\n ");
}

function monthDay(day: number | "last") {
  if (day === "last") {
    return "-1";
  }
  return String(day);
}

export function ruleOf(repeat: Repeat) {
  const days = (list: number[]) => list.map((day) => WEEKDAYS[day] ?? "").join(",");
  if (repeat.kind === "daily" || repeat.kind === "periodically") {
    return "FREQ=DAILY";
  }
  if (repeat.kind === "weekly") {
    return `FREQ=WEEKLY;BYDAY=${days(repeat.days)}`;
  }
  if (repeat.kind === "yearly") {
    return "FREQ=YEARLY";
  }
  if (repeat.kind === "monthly" && "week" in repeat) {
    return `FREQ=MONTHLY;BYDAY=${monthDay(repeat.week)}${WEEKDAYS[repeat.weekday] ?? ""}`;
  }
  if (repeat.kind === "monthly") {
    return `FREQ=MONTHLY;BYMONTHDAY=${monthDay(repeat.day)}`;
  }
  const every = `INTERVAL=${String(repeat.every)}`;
  if (repeat.unit === "week") {
    return `FREQ=WEEKLY;${every};BYDAY=${days(repeat.days)};WKST=MO`;
  }
  return `FREQ=MONTHLY;${every};BYMONTHDAY=${monthDay(repeat.day)}`;
}

function untilPart({ untilDate, timezone }: IcsMeeting) {
  if (!untilDate) {
    return "";
  }
  return `;UNTIL=${utc(momentIn(timezone, untilDate, "23:59"))}`;
}

function eventLines(meeting: IcsMeeting, status: string, party?: Party) {
  const { id, title, description, location, timezone, startTime, minutes, repeat } = meeting;
  const zone = `;TZID=${timezone}`;
  const uid = `UID:${id}@devidian`;
  const about = [
    `SUMMARY:${escaped(title)}`,
    `DESCRIPTION:${escaped([description, meeting.url].filter(Boolean).join("\n\n"))}`,
    `LOCATION:${escaped(location)}`,
    `URL:${meeting.url}`,
    `SEQUENCE:${String(meeting.sequence)}`,
    `DTSTAMP:${utc(meeting.updatedAt)}`,
    `STATUS:${status}`,
  ];
  if (party) {
    const { organizer, attendee } = party;
    about.push(
      `ORGANIZER;CN=${quoted(organizer.name)}:mailto:${organizer.email}`,
      `ATTENDEE;CN=${quoted(attendee.name)};ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=FALSE:mailto:${attendee.email}`,
    );
  }
  const duration = `DURATION:PT${String(minutes)}M`;
  const main = [
    "BEGIN:VEVENT",
    uid,
    `DTSTART${zone}:${local(meeting.startDate, startTime)}`,
    duration,
    ...about,
  ];
  if (repeat) {
    main.push(`RRULE:${ruleOf(repeat)}${untilPart(meeting)}`);
  }
  const lines = [...main];
  const moved: string[] = [];
  for (const { day, date, time } of meeting.changes) {
    if (!date || !time) {
      lines.push(`EXDATE${zone}:${local(day, startTime)}`);
      continue;
    }
    moved.push(
      "BEGIN:VEVENT",
      uid,
      `RECURRENCE-ID${zone}:${local(day, startTime)}`,
      `DTSTART${zone}:${local(date, time)}`,
      duration,
      ...about,
      "END:VEVENT",
    );
  }
  return [...lines, "END:VEVENT", ...moved];
}

function calendar(head: string[], body: string[]) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Devidian//Devidian//EN",
    "CALSCALE:GREGORIAN",
    ...head,
    ...body,
    "END:VCALENDAR",
  ];
  return `${lines.map(folded).join("\r\n")}\r\n`;
}

const STATUS = { REQUEST: "CONFIRMED", CANCEL: "CANCELLED" };

export type InviteMethod = keyof typeof STATUS;

// What goes along with an email, so it lands in a calendar and changes there later.
export function inviteIcs(method: InviteMethod, meeting: IcsMeeting, party: Party, now: Date) {
  return calendar(
    [`METHOD:${method}`],
    [
      ...timezoneLines(meeting.timezone, meeting.startDate, now),
      ...eventLines(meeting, STATUS[method], party),
    ],
  );
}

function taskLines({ id, title, dueDate, updatedAt, url }: IcsTask) {
  return [
    "BEGIN:VEVENT",
    `UID:${id}@devidian-task`,
    `DTSTART;VALUE=DATE:${compact(dueDate)}`,
    `SUMMARY:${escaped(title)}`,
    `DESCRIPTION:${url}`,
    `URL:${url}`,
    `DTSTAMP:${utc(updatedAt)}`,
    "TRANSP:TRANSPARENT",
    "END:VEVENT",
  ];
}

// What someone's calendar app reads from their link every now and then.
export function feedIcs(name: string, meetings: IcsMeeting[], tasks: IcsTask[], now: Date) {
  const starts = new Map<string, string>();
  for (const { timezone, startDate } of meetings) {
    starts.set(timezone, [startDate, starts.get(timezone) ?? startDate].sort()[0] ?? startDate);
  }
  return calendar(
    ["METHOD:PUBLISH", `X-WR-CALNAME:${escaped(name)}`, "REFRESH-INTERVAL;VALUE=DURATION:PT1H"],
    [
      ...[...starts].flatMap(([timezone, startDate]) => timezoneLines(timezone, startDate, now)),
      ...meetings.flatMap((meeting) => eventLines(meeting, "CONFIRMED")),
      ...tasks.flatMap(taskLines),
    ],
  );
}
