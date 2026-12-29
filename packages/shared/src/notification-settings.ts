import { z } from "zod";
import type { NotificationKind } from "./inbox.js";
import { timeOfDaySchema } from "./tasks.js";

// Every kind but reminders, which say it per moment.
export const SETTING_KINDS = [
  "assigned",
  "mentioned",
  "commented",
  "attached",
  "added",
  "due",
  "completed",
  "unblocked",
  "field",
  "shared",
  "today",
  "sprint",
  "meeting",
  "chat",
  "decision",
] as const satisfies NotificationKind[];
export const settingKindSchema = z.enum(SETTING_KINDS);

const channels = { app: z.boolean(), email: z.boolean(), push: z.boolean() };

// Settings from before there was push get it for everything that wasn't turned off.
function withPush(value: unknown) {
  if (typeof value !== "object" || value === null || "push" in value) {
    return value;
  }
  const { app, email } = value as Record<string, unknown>;
  return { ...value, push: app === true || email === true };
}

const channelsSchema = z.preprocess(withPush, z.object(channels));

export const REMINDERS_MAX = 10;
export const REMINDER_AMOUNT_MAX = 99;

const reminderMomentSchema = z.preprocess(
  withPush,
  z.object({
    // Zero days is the day itself.
    amount: z.number().int().min(0).max(REMINDER_AMOUNT_MAX),
    // Hours count from the time of a task, so they only work for one that has a time.
    unit: z.enum(["hours", "days", "weeks"]),
    // After the due date instead of before it, for a task that is still open then.
    after: z.boolean(),
    ...channels,
  }),
);

type Moment = Pick<z.infer<typeof reminderMomentSchema>, "amount" | "unit" | "after">;

export function isSameMoment(one: Moment, other: Moment) {
  if (one.amount !== other.amount) {
    return false;
  }
  if (one.amount === 0) {
    return (one.unit === "hours") === (other.unit === "hours");
  }
  return one.unit === other.unit && one.after === other.after;
}

export const remindersSchema = z
  .array(reminderMomentSchema)
  .max(REMINDERS_MAX)
  .refine(
    (moments) =>
      moments.every((moment, index) =>
        moments.slice(index + 1).every((other) => !isSameMoment(moment, other)),
      ),
    "Every moment can be in the list once",
  );

const quietSchema = z.object({
  // Between these times; the end can be on the next day.
  hours: z.boolean(),
  from: timeOfDaySchema,
  until: timeOfDaySchema,
  // Weekdays without email and push, Monday is 0.
  daysOff: z.array(z.number().int().min(0).max(6)).max(7),
});

const settings = {
  // Off means no notifications by email at all.
  email: z.boolean(),
  channels: z.record(settingKindSchema, channelsSchema),
  reminders: remindersSchema,
  // When reminders that count in days come.
  reminderTime: timeOfDaySchema,
  quiet: quietSchema,
};
const notificationSettingsSchema = z.object(settings);

export const notificationChangesSchema = z
  .object({ ...settings, channels: z.partialRecord(settingKindSchema, channelsSchema) })
  .partial();

export const notificationSettingsPageSchema = z.object({
  settings: notificationSettingsSchema,
  // Whether anything differs from what it falls back to.
  changed: z.boolean(),
  // Whether this server can send email.
  mail: z.boolean(),
});

export const taskRemindersSchema = z.object({
  moments: remindersSchema,
  // Chosen for this task instead of the usual ones.
  own: z.boolean(),
  time: timeOfDaySchema,
  // Whether email can come: the server sends it and they didn't turn it off.
  mail: z.boolean(),
});

export type Channels = z.infer<typeof channelsSchema>;
export type SettingKind = z.infer<typeof settingKindSchema>;
export type ReminderMoment = z.infer<typeof reminderMomentSchema>;
export type QuietHours = z.infer<typeof quietSchema>;
export type NotificationSettings = z.infer<typeof notificationSettingsSchema>;
export type NotificationChangesInput = z.infer<typeof notificationChangesSchema>;
export type NotificationSettingsPage = z.infer<typeof notificationSettingsPageSchema>;
export type TaskReminders = z.infer<typeof taskRemindersSchema>;

const everywhere = { app: true, email: true, push: true };
const appOnly = { app: true, email: false, push: false };

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  email: true,
  channels: {
    assigned: everywhere,
    mentioned: everywhere,
    commented: everywhere,
    attached: everywhere,
    added: everywhere,
    due: everywhere,
    completed: appOnly,
    unblocked: everywhere,
    field: appOnly,
    shared: everywhere,
    today: { app: true, email: false, push: true },
    sprint: everywhere,
    meeting: everywhere,
    chat: everywhere,
    decision: everywhere,
  },
  reminders: [
    { amount: 1, unit: "days", after: false, ...everywhere },
    // The daily list already says it in the app.
    { amount: 0, unit: "days", after: false, app: false, email: true, push: false },
  ],
  reminderTime: "09:00",
  quiet: { hours: false, from: "18:00", until: "08:00", daysOff: [] },
};

export function withChanges(
  base: NotificationSettings,
  changes: NotificationChangesInput,
): NotificationSettings {
  return { ...base, ...changes, channels: { ...base.channels, ...changes.channels } };
}

// One set of changes on top of another.
export function changedSettings(
  before: NotificationChangesInput,
  changes: NotificationChangesInput,
): NotificationChangesInput {
  return { ...before, ...changes, channels: { ...before.channels, ...changes.channels } };
}

// Where something ends up. What someone only wants by email comes in the app when the server
// can't send any.
export function channelsFor(wanted: Channels, email: boolean, mail: boolean): Channels {
  if (!mail) {
    return { ...wanted, app: wanted.app || wanted.email, email: false };
  }
  return { ...wanted, email: wanted.email && email };
}
