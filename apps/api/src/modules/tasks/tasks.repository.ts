import { and, asc, eq, isNotNull, isNull, project, sql, task, type Database } from "@devidian/db";
import type { CreateTaskInput, Task, TaskFilter, UpdateTaskInput } from "@devidian/shared";
import { assigneesByTask, setAssignees } from "./task-assignees.js";
import { taskColumns, toTask, type TaskRow } from "./task-row.js";

export interface TasksRepository {
  list: (projectId: string, filter: TaskFilter) => Promise<Task[]>;
  create: (projectId: string, input: CreateTaskInput, createdById: string) => Promise<Task>;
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
  async function withAssignees(rows: TaskRow[]) {
    const assignees = await assigneesByTask(
      db,
      rows.map((row) => row.id),
    );
    return rows.map((row) => toTask(row, assignees.get(row.id) ?? []));
  }

  async function find(projectId: string, number: number) {
    const rows = await db
      .select(taskColumns)
      .from(task)
      .where(and(eq(task.projectId, projectId), eq(task.number, number)));
    const [found] = await withAssignees(rows);
    return found;
  }

  return {
    list: async (projectId, filter) => {
      const rows = await db
        .select(taskColumns)
        .from(task)
        .where(and(eq(task.projectId, projectId), filterCondition(filter)))
        .orderBy(asc(task.position));
      return withAssignees(rows);
    },
    create: async (projectId, { title, sectionId }, createdById) => {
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
            sectionId,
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
    update: async (projectId, number, { completed, assigneeIds, ...changes }) => {
      const where = and(eq(task.projectId, projectId), eq(task.number, number));
      // Touching updatedAt also covers a change that only swaps the assignees.
      const values = { ...changes, completedAt: completedAt(completed), updatedAt: new Date() };
      await db.transaction(async (tx) => {
        const [row] = await tx.update(task).set(values).where(where).returning({ id: task.id });
        if (row && assigneeIds) {
          await setAssignees(tx, row.id, assigneeIds);
        }
      });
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
