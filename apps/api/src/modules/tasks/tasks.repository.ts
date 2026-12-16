import { and, asc, eq, isNotNull, isNull, project, sql, task, type Database } from "@devidian/db";
import type { Task, TaskFilter, UpdateTaskInput } from "@devidian/shared";

export interface TasksRepository {
  list: (projectId: string, filter: TaskFilter) => Promise<Task[]>;
  create: (projectId: string, title: string, createdById: string) => Promise<Task>;
  update: (
    projectId: string,
    number: number,
    changes: UpdateTaskInput,
  ) => Promise<Task | undefined>;
  remove: (projectId: string, number: number) => Promise<boolean>;
}

const columns = {
  id: task.id,
  number: task.number,
  title: task.title,
  description: task.description,
  completedAt: task.completedAt,
  createdAt: task.createdAt,
};

interface TaskRow {
  id: string;
  number: number;
  title: string;
  description: string;
  completedAt: Date | null;
  createdAt: Date;
}

function toTask({ completedAt, createdAt, ...row }: TaskRow): Task {
  return { ...row, completed: completedAt !== null, createdAt: createdAt.toISOString() };
}

function filterCondition(filter: TaskFilter) {
  if (filter === "incomplete") {
    return isNull(task.completedAt);
  }
  if (filter === "completed") {
    return isNotNull(task.completedAt);
  }
  return undefined;
}

function completedAt(completed: boolean | undefined) {
  if (completed === undefined) {
    return undefined;
  }
  if (completed) {
    return new Date();
  }
  return null;
}

export function createTasksRepository(db: Database): TasksRepository {
  return {
    list: async (projectId, filter) => {
      const rows = await db
        .select(columns)
        .from(task)
        .where(and(eq(task.projectId, projectId), filterCondition(filter)))
        .orderBy(asc(task.position));
      return rows.map(toTask);
    },
    create: (projectId, title, createdById) =>
      db.transaction(async (tx) => {
        const [counter] = await tx
          .update(project)
          .set({ taskCounter: sql`${project.taskCounter} + 1` })
          .where(eq(project.id, projectId))
          .returning({ number: project.taskCounter });
        const [last] = await tx
          .select({ position: sql<number>`coalesce(max(${task.position}), 0)` })
          .from(task)
          .where(eq(task.projectId, projectId));
        const [row] = await tx
          .insert(task)
          .values({
            projectId,
            title,
            createdById,
            number: counter?.number ?? 1,
            position: (last?.position ?? 0) + 1,
          })
          .returning(columns);
        if (!row) {
          throw new Error("Could not create the task");
        }
        return toTask(row);
      }),
    update: async (projectId, number, { completed, ...changes }) => {
      const [row] = await db
        .update(task)
        .set({ ...changes, completedAt: completedAt(completed) })
        .where(and(eq(task.projectId, projectId), eq(task.number, number)))
        .returning(columns);
      if (!row) {
        return undefined;
      }
      return toTask(row);
    },
    remove: async (projectId, number) => {
      const removed = await db
        .delete(task)
        .where(and(eq(task.projectId, projectId), eq(task.number, number)))
        .returning({ id: task.id });
      return removed.length > 0;
    },
  };
}
