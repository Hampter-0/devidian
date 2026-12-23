import {
  and,
  asc,
  eq,
  inArray,
  isNull,
  lte,
  notification,
  notInArray,
  project,
  sql,
  task,
  taskAssignee,
  type Database,
} from "@devidian/db";
import type { Recipient } from "./inbox.repository.js";

export interface DailyTasksRepository {
  // Open tasks due by that day, for the people who don't have a list for it yet.
  due: (userIds: string[], day: string) => Promise<{ userId: string; taskId: string }[]>;
  add: (recipient: Recipient, day: string, taskIds: string[]) => Promise<void>;
}

export function createDailyTasksRepository(db: Database): DailyTasksRepository {
  return {
    due: (userIds, day) => {
      const done = db
        .select({ userId: notification.userId })
        .from(notification)
        .where(eq(notification.day, day));
      return db
        .select({ userId: taskAssignee.userId, taskId: task.id })
        .from(taskAssignee)
        .innerJoin(task, eq(task.id, taskAssignee.taskId))
        .innerJoin(project, eq(project.id, task.projectId))
        .where(
          and(
            inArray(taskAssignee.userId, userIds),
            notInArray(taskAssignee.userId, done),
            isNull(task.completedAt),
            lte(task.dueDate, day),
            isNull(project.archivedAt),
          ),
        )
        .orderBy(asc(task.dueDate), sql`${task.dueTime} asc nulls last`, asc(task.createdAt));
    },
    add: async (recipient, day, taskIds) => {
      await db
        .insert(notification)
        .values({ ...recipient, kind: "today", day, dayTaskIds: taskIds })
        .onConflictDoNothing();
    },
  };
}
