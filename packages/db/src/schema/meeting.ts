import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { id, timestamps } from "./columns.js";
import { project } from "./project.js";
import { team } from "./team.js";

export const meeting = pgTable(
  "meeting",
  {
    id: id(),
    projectId: uuid()
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    title: text().notNull(),
    description: text().notNull().default(""),
    location: text().notNull().default(""),
    startDate: date({ mode: "string" }).notNull(),
    // On the clock of its time zone.
    startTime: text().notNull(),
    minutes: integer().notNull(),
    timezone: text().notNull(),
    // Matches repeatSchema in @devidian/shared; empty for one that happens once.
    repeat: jsonb(),
    untilDate: date({ mode: "string" }),
    everyone: boolean().notNull().default(false),
    // Goes up with every change, for the calendars it was sent to.
    sequence: integer().notNull().default(0),
    createdById: uuid().references(() => user.id, { onDelete: "set null" }),
    // Called off; it stays a while to tell everyone.
    cancelledAt: timestamp({ withTimezone: true }),
    ...timestamps(),
  },
  (table) => [index().on(table.projectId)],
);

export const meetingPerson = pgTable(
  "meeting_person",
  {
    meetingId: uuid()
      .notNull()
      .references(() => meeting.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.meetingId, table.userId] })],
);

export const meetingTeam = pgTable(
  "meeting_team",
  {
    meetingId: uuid()
      .notNull()
      .references(() => meeting.id, { onDelete: "cascade" }),
    teamId: uuid()
      .notNull()
      .references(() => team.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.meetingId, table.teamId] })],
);

// One of a repeating meeting that is different: called off, or at another time.
export const meetingChange = pgTable(
  "meeting_change",
  {
    meetingId: uuid()
      .notNull()
      .references(() => meeting.id, { onDelete: "cascade" }),
    day: date({ mode: "string" }).notNull(),
    // Both empty when it is called off.
    date: date({ mode: "string" }),
    time: text(),
  },
  (table) => [primaryKey({ columns: [table.meetingId, table.day] })],
);

// Who has it in their mail, and which version of it.
export const meetingInvite = pgTable(
  "meeting_invite",
  {
    meetingId: uuid()
      .notNull()
      .references(() => meeting.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    sequence: integer().notNull(),
  },
  (table) => [primaryKey({ columns: [table.meetingId, table.userId] })],
);

// The link other calendars read someone's meetings from. Who has it can read them too.
export const calendarFeed = pgTable("calendar_feed", {
  userId: uuid()
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  token: text().notNull().unique(),
  tasks: boolean().notNull().default(false),
});
