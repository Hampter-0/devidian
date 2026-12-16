import {
  and,
  asc,
  eq,
  isNotNull,
  isNull,
  project,
  sql,
  task,
  user,
  type Database,
} from "@devidian/db";
import type { Task, TaskFilter, UpdateTaskInput } from "@devidian/shared";
import { taskColumns, toTask } from "./task-row.js";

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
  function select() {
    return db.select(taskColumns).from(task).leftJoin(user, eq(user.id, task.assigneeId));
  }

  async function find(projectId: string, number: number) {
    const [row] = await select().where(and(eq(task.projectId, projectId), eq(task.number, number)));
    if (!row) {
      return undefined;
    }
    return toTask(row);
  }

  return {
    list: async (projectId, filter) => {
      const rows = await select()
        .where(and(eq(task.projectId, projectId), filterCondition(filter)))
        .orderBy(asc(task.position));
      return rows.map(toTask);
    },
    create: async (projectId, title, createdById) => {
      const number = await db.transaction(async (tx) => {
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
          .returning({ number: task.number });
        if (!row) {
          throw new Error("Could not create the task");
        }
        return row.number;
      });
      const created = await find(projectId, number);
      if (!created) {
        throw new Error("Could not read the new task");
      }
      return created;
    },
    update: async (projectId, number, { completed, ...changes }) => {
      await db
        .update(task)
        .set({ ...changes, completedAt: completedAt(completed) })
        .where(and(eq(task.projectId, projectId), eq(task.number, number)));
      return find(projectId, number);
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
