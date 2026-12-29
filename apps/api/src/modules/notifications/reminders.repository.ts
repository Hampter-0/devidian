import {
  and,
  eq,
  gte,
  isNotNull,
  isNull,
  jobRun,
  lte,
  notification,
  project,
  task,
  taskAssignee,
  taskReminder,
  type Database,
} from "@devidian/db";
import { remindersSchema, type ReminderMoment } from "@devidian/shared";
import type { Delivery } from "./delivery.js";
import type { DueTask } from "./reminder-times.js";

export interface ReminderTask extends DueTask {
  taskId: string;
  userId: string;
}

// About a task, or about a sprint that ends.
export interface NewReminder extends Delivery {
  about: { taskId: string } | { sprintId: string };
  userId: string;
}

export interface RemindersRepository {
  // Tasks with moments someone chose for them.
  own: () => Promise<(ReminderTask & { moments: ReminderMoment[] })[]>;
  assigned: (from: string, to: string) => Promise<ReminderTask[]>;
  ranUntil: () => Promise<Date | undefined>;
  // False when another server just did this stretch of time.
  finish: (since: Date | undefined, until: Date, reminders: NewReminder[]) => Promise<boolean>;
  find: (userId: string, taskId: string) => Promise<ReminderMoment[] | undefined>;
  isAssigned: (userId: string, taskId: string) => Promise<boolean>;
  set: (userId: string, taskId: string, moments: ReminderMoment[]) => Promise<void>;
  reset: (userId: string, taskId: string) => Promise<void>;
  // For the moments they chose per task.
  stopEmail: (userId: string) => Promise<void>;
}

const JOB = "reminders";
const stored = remindersSchema.catch([]);

function subjectOf(about: NewReminder["about"]) {
  if ("taskId" in about) {
    return { kind: "reminder" as const, isAbout: eq(notification.taskId, about.taskId) };
  }
  return { kind: "sprint" as const, isAbout: eq(notification.sprintId, about.sprintId) };
}

function withDate<T extends { dueDate: string | null }>(rows: T[]) {
  return rows.flatMap((row) => {
    if (row.dueDate === null) {
      return [];
    }
    return { ...row, dueDate: row.dueDate };
  });
}

export function createRemindersRepository(db: Database): RemindersRepository {
  const isOpen = and(isNull(task.completedAt), isNotNull(task.dueDate), isNull(project.archivedAt));
  const ofPerson = (userId: string, taskId: string) =>
    and(eq(taskReminder.userId, userId), eq(taskReminder.taskId, taskId));

  return {
    own: async () => {
      const rows = await db
        .select({
          taskId: task.id,
          userId: taskReminder.userId,
          dueDate: task.dueDate,
          dueTime: task.dueTime,
          moments: taskReminder.moments,
        })
        .from(taskReminder)
        .innerJoin(task, eq(task.id, taskReminder.taskId))
        .innerJoin(project, eq(project.id, task.projectId))
        .where(isOpen);
      return withDate(rows).map((row) => ({ ...row, moments: stored.parse(row.moments) }));
    },
    assigned: async (from, to) => {
      const rows = await db
        .select({
          taskId: task.id,
          userId: taskAssignee.userId,
          dueDate: task.dueDate,
          dueTime: task.dueTime,
        })
        .from(taskAssignee)
        .innerJoin(task, eq(task.id, taskAssignee.taskId))
        .innerJoin(project, eq(project.id, task.projectId))
        .where(and(isOpen, gte(task.dueDate, from), lte(task.dueDate, to)));
      return withDate(rows);
    },
    ranUntil: async () => {
      const [row] = await db.select().from(jobRun).where(eq(jobRun.name, JOB));
      return row?.ranUntil;
    },
    finish: (since, until, reminders) =>
      db.transaction(async (tx) => {
        if (!since) {
          await tx.insert(jobRun).values({ name: JOB, ranUntil: until }).onConflictDoNothing();
          return true;
        }
        const claimed = await tx
          .update(jobRun)
          .set({ ranUntil: until })
          .where(and(eq(jobRun.name, JOB), eq(jobRun.ranUntil, since)))
          .returning();
        if (claimed.length === 0) {
          return false;
        }
        for (const { about, ...recipient } of reminders) {
          const { kind, isAbout } = subjectOf(about);
          // The last reminder says it all.
          await tx
            .delete(notification)
            .where(
              and(
                eq(notification.kind, kind),
                eq(notification.userId, recipient.userId),
                isAbout,
                isNull(notification.readAt),
                isNull(notification.archivedAt),
                eq(notification.bookmarked, false),
              ),
            );
          await tx.insert(notification).values({ ...about, ...recipient, kind });
        }
        return true;
      }),
    find: async (userId, taskId) => {
      const [row] = await db
        .select({ moments: taskReminder.moments })
        .from(taskReminder)
        .where(ofPerson(userId, taskId));
      return row && stored.parse(row.moments);
    },
    isAssigned: async (userId, taskId) => {
      const rows = await db
        .select({ id: taskAssignee.taskId })
        .from(taskAssignee)
        .where(and(eq(taskAssignee.userId, userId), eq(taskAssignee.taskId, taskId)));
      return rows.length > 0;
    },
    set: async (userId, taskId, moments) => {
      await db
        .insert(taskReminder)
        .values({ userId, taskId, moments })
        .onConflictDoUpdate({
          target: [taskReminder.taskId, taskReminder.userId],
          set: { moments },
        });
    },
    reset: async (userId, taskId) => {
      await db.delete(taskReminder).where(ofPerson(userId, taskId));
    },
    stopEmail: async (userId) => {
      const rows = await db.select().from(taskReminder).where(eq(taskReminder.userId, userId));
      for (const { taskId, moments } of rows) {
        const quiet = stored.parse(moments).map((moment) => ({ ...moment, email: false }));
        await db.update(taskReminder).set({ moments: quiet }).where(ofPerson(userId, taskId));
      }
    },
  };
}
