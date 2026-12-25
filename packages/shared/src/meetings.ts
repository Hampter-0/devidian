import { z } from "zod";
import { personSchema } from "./people.js";
import { timezoneSchema } from "./profile.js";
import { nextRepeat, repeatSchema, shiftDay, type Repeat } from "./repeat.js";
import { timeOfDaySchema } from "./tasks.js";

export const MEETING_MINUTES_MAX = 24 * 60;

// "Periodically" counts from when a task is completed, which a meeting never is.
const meetingRepeatSchema = repeatSchema.refine(
  ({ kind }) => kind !== "periodically",
  "Pick how often it comes back",
);

const fields = {
  title: z.string().trim().min(1, "Give the meeting a name").max(200),
  description: z.string().max(5000),
  // A room, or a link to call in.
  location: z.string().trim().max(500),
  // The first day, and the time on the clock in its own time zone.
  startDate: z.iso.date(),
  startTime: timeOfDaySchema,
  minutes: z.number().int().min(5).max(MEETING_MINUTES_MAX),
  timezone: timezoneSchema,
  repeat: meetingRepeatSchema.nullable(),
  // The last day it can be on; null goes on.
  untilDate: z.iso.date().nullable(),
  // Everyone in the project, whoever that is by then; else the people and teams.
  everyone: z.boolean(),
};

export const saveMeetingSchema = z
  .object({
    ...fields,
    personIds: z.array(z.uuid()).max(500),
    teamIds: z.array(z.uuid()).max(100),
  })
  .refine(({ startDate, untilDate }) => untilDate === null || untilDate >= startDate, {
    path: ["untilDate"],
    error: "The last day can't be before the first",
  });

export const meetingSchema = z.object({
  ...fields,
  id: z.string(),
  personIds: z.array(z.string()),
  teamIds: z.array(z.string()),
  // Who that comes down to now.
  people: z.array(personSchema),
});

export const occurrenceSchema = z.object({
  meetingId: z.string(),
  // The day it was planned on, which is how one of many is told apart.
  day: z.iso.date(),
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
  // Moved to another time than the others.
  moved: z.boolean(),
});

export const planningSchema = z.object({
  meetings: z.array(meetingSchema),
  occurrences: z.array(occurrenceSchema),
});

export const planningRangeSchema = z
  .object({ from: z.iso.date(), to: z.iso.date() })
  .refine(
    ({ from, to }) => from <= to && (shiftDay(from, 370) ?? "") >= to,
    "Ask for up to a year",
  );

// One of many: called off, or on another day or time.
export const changeOccurrenceSchema = z.union([
  z.object({ cancelled: z.literal(true) }),
  z.object({ date: z.iso.date(), time: timeOfDaySchema }),
]);

export const calendarFeedSchema = z.object({
  // Null while there is no link.
  url: z.string().nullable(),
  // Whether tasks with a due date are in it too.
  tasks: z.boolean(),
});
export const changeCalendarFeedSchema = z.object({ tasks: z.boolean() });

export type Meeting = z.infer<typeof meetingSchema>;
export type SaveMeetingInput = z.infer<typeof saveMeetingSchema>;
export type Occurrence = z.infer<typeof occurrenceSchema>;
export type Planning = z.infer<typeof planningSchema>;
export type ChangeOccurrenceInput = z.infer<typeof changeOccurrenceSchema>;
export type CalendarFeed = z.infer<typeof calendarFeedSchema>;

// Every week or month, for finding the first day a rule fits.
function everyTime(repeat: Repeat): Repeat {
  if (repeat.kind !== "custom") {
    return repeat;
  }
  return { ...repeat, every: 1 };
}

// The first day from this one on that fits the rule.
export function firstRepeat(repeat: Repeat | null, day: string) {
  if (!repeat || repeat.kind === "yearly" || repeat.kind === "periodically") {
    return day;
  }
  const before = shiftDay(day, -1) ?? day;
  return nextRepeat(everyTime(repeat), before, before);
}

interface Rule {
  startDate: string;
  repeat: Repeat | null;
  untilDate: string | null;
}

// The days of a meeting between these two, both included.
export function meetingDays({ startDate, repeat, untilDate }: Rule, from: string, to: string) {
  const last = [to, untilDate ?? to].sort()[0] ?? to;
  const days: string[] = [];
  let day = startDate;
  while (day <= last) {
    if (day >= from) {
      days.push(day);
    }
    if (!repeat) {
      break;
    }
    day = nextRepeat(repeat, day, day);
  }
  return days;
}

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const WORKDAYS = "0,1,2,3,4";
const WEEKS: Record<string, string> = { 1: "first", 2: "second", 3: "third", 4: "fourth" };

function dayNames(days: number[]) {
  const sorted = [...days].sort((a, b) => a - b);
  if (sorted.join() === WORKDAYS) {
    return "weekday";
  }
  return sorted.map((day) => DAY_NAMES[day]).join(", ");
}

function onDay(day: number | "last") {
  if (day === "last") {
    return "the last day";
  }
  return `day ${String(day)}`;
}

function everyFew(every: number, unit: string) {
  if (every === 1) {
    return `Every ${unit}`;
  }
  return `Every ${String(every)} ${unit}s`;
}

// Such as "Every weekday" or "Every 2 weeks on Mon, Thu".
export function describeRepeat(repeat: Repeat) {
  if (repeat.kind === "daily" || repeat.kind === "periodically") {
    return "Every day";
  }
  if (repeat.kind === "weekly") {
    return `Every ${dayNames(repeat.days)}`;
  }
  if (repeat.kind === "yearly") {
    return "Every year";
  }
  if (repeat.kind === "monthly" && "week" in repeat) {
    const week = WEEKS[String(repeat.week)] ?? "last";
    return `Every month on the ${week} ${DAY_NAMES[repeat.weekday] ?? ""}`;
  }
  if (repeat.kind === "monthly") {
    return `Every month on ${onDay(repeat.day)}`;
  }
  if (repeat.unit === "week") {
    return `${everyFew(repeat.every, "week")} on ${dayNames(repeat.days)}`;
  }
  return `${everyFew(repeat.every, "month")} on ${onDay(repeat.day)}`;
}
