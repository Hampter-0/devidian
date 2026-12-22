import {
  and,
  eq,
  isNull,
  ne,
  notInArray,
  task,
  taskAssignee,
  taskCollaborator,
  taskDependency,
  type Database,
} from "@devidian/db";

export interface RecipientsRepository {
  followers: (taskId: string) => Promise<string[]>;
  // Who has an open task that waited for this one and now waits for nothing.
  unblockedBy: (taskId: string) => Promise<{ taskId: string; userId: string }[]>;
}

export function createRecipientsRepository(db: Database): RecipientsRepository {
  return {
    followers: async (taskId) => {
      const rows = await db
        .select({ userId: taskCollaborator.userId })
        .from(taskCollaborator)
        .where(eq(taskCollaborator.taskId, taskId));
      return rows.map(({ userId }) => userId);
    },
    unblockedBy: (taskId) => {
      const stillWaiting = db
        .select({ id: taskDependency.blockedId })
        .from(taskDependency)
        .innerJoin(task, eq(task.id, taskDependency.blockingId))
        .where(and(isNull(task.completedAt), ne(task.id, taskId)));
      return db
        .select({ taskId: taskDependency.blockedId, userId: taskAssignee.userId })
        .from(taskDependency)
        .innerJoin(task, eq(task.id, taskDependency.blockedId))
        .innerJoin(taskAssignee, eq(taskAssignee.taskId, task.id))
        .where(
          and(
            eq(taskDependency.blockingId, taskId),
            isNull(task.completedAt),
            notInArray(task.id, stillWaiting),
          ),
        );
    },
  };
}
