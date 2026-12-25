import {
  and,
  calendarFeed,
  eq,
  isNotNull,
  isNull,
  project,
  task,
  taskAssignee,
  type Database,
} from "@devidian/db";

interface Feed {
  userId: string;
  token: string;
  tasks: boolean;
}

export interface CalendarFeedRepository {
  ofUser: (userId: string) => Promise<Feed | undefined>;
  byToken: (token: string) => Promise<Feed | undefined>;
  // A new token makes the old link stop working.
  setToken: (userId: string, token: string) => Promise<void>;
  setTasks: (userId: string, tasks: boolean) => Promise<void>;
  remove: (userId: string) => Promise<void>;
  // Their open tasks with a due date.
  tasks: (
    userId: string,
  ) => Promise<{ id: string; title: string; dueDate: string; updatedAt: Date; ref: string }[]>;
}

export function createCalendarFeedRepository(db: Database): CalendarFeedRepository {
  return {
    ofUser: async (userId) => {
      const [row] = await db.select().from(calendarFeed).where(eq(calendarFeed.userId, userId));
      return row;
    },
    byToken: async (token) => {
      const [row] = await db.select().from(calendarFeed).where(eq(calendarFeed.token, token));
      return row;
    },
    setToken: async (userId, token) => {
      await db
        .insert(calendarFeed)
        .values({ userId, token })
        .onConflictDoUpdate({ target: calendarFeed.userId, set: { token } });
    },
    setTasks: async (userId, tasks) => {
      await db.update(calendarFeed).set({ tasks }).where(eq(calendarFeed.userId, userId));
    },
    remove: async (userId) => {
      await db.delete(calendarFeed).where(eq(calendarFeed.userId, userId));
    },
    tasks: async (userId) => {
      const rows = await db
        .select({
          id: task.id,
          title: task.title,
          dueDate: task.dueDate,
          updatedAt: task.updatedAt,
          key: project.key,
          number: task.number,
        })
        .from(taskAssignee)
        .innerJoin(task, eq(task.id, taskAssignee.taskId))
        .innerJoin(project, eq(project.id, task.projectId))
        .where(
          and(
            eq(taskAssignee.userId, userId),
            isNull(task.completedAt),
            isNotNull(task.dueDate),
            isNull(project.archivedAt),
          ),
        );
      return rows.map(({ key, number, dueDate, ...row }) => ({
        ...row,
        dueDate: dueDate ?? "",
        ref: `${key}-${String(number)}`,
      }));
    },
  };
}
