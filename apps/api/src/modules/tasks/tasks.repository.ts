import { and, eq, isNull, task, type Database } from "@devidian/db";
import type { CreateTaskInput, Task, UpdateTaskInput } from "@devidian/shared";
import { numberNewTask } from "../fields/field-numbers.js";
import { setAssignees } from "./task-assignees.js";
import { follow } from "./task-followers.js";
import { setLabels } from "./task-labels.js";
import { endPosition, nextNumber } from "./task-numbering.js";
import { createTaskReader, type TaskReader } from "./task-reader.js";

// With the sprint looked up.
type NewTaskInput = Omit<CreateTaskInput, "sprintId"> & { sprintId?: string | null };

export interface TasksRepository extends TaskReader {
  create: (projectId: string, input: NewTaskInput, createdById: string) => Promise<Task>;
  update: (
    projectId: string,
    number: number,
    changes: UpdateTaskInput,
  ) => Promise<Task | undefined>;
  remove: (projectId: string, number: number) => Promise<boolean>;
  complete: (taskId: string) => Promise<void>;
  titleOf: (taskId: string) => Promise<string | undefined>;
  // Whether a task of this project can get subtasks: it isn't one itself.
  parentFor: (projectId: string, id: string) => Promise<boolean>;
  // Whether the task can go under that parent: not itself, and it has no subtasks of its own.
  canNest: (projectId: string, number: number, parentId: string) => Promise<boolean>;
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
  const reader = createTaskReader(db);
  const { find } = reader;

  return {
    ...reader,
    create: async (projectId, { title, sectionId, parentId, dueDate, sprintId }, createdById) => {
      const number = await db.transaction(async (tx) => {
        const [row] = await tx
          .insert(task)
          .values({
            projectId,
            title,
            sectionId,
            parentId,
            dueDate,
            sprintId,
            createdById,
            number: await nextNumber(tx, projectId),
            position: await endPosition(tx, projectId),
          })
          .returning({ id: task.id, number: task.number });
        if (!row) {
          throw new Error("Could not create the task");
        }
        await numberNewTask(tx, projectId, row.id);
        await follow(tx, row.id, [createdById]);
        return row.number;
      });
      const created = await find(projectId, number);
      if (!created) {
        throw new Error("Could not read the new task");
      }
      return created;
    },
    update: async (projectId, number, { completed, assigneeIds, labelIds, ...changes }) => {
      const where = and(eq(task.projectId, projectId), eq(task.number, number));
      // Touching updatedAt also covers a change that only swaps the assignees.
      const values = { ...changes, completedAt: completedAt(completed), updatedAt: new Date() };
      await db.transaction(async (tx) => {
        const [row] = await tx.update(task).set(values).where(where).returning({ id: task.id });
        if (row && assigneeIds) {
          await setAssignees(tx, row.id, assigneeIds);
        }
        if (row && labelIds) {
          await setLabels(tx, row.id, labelIds);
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
    complete: async (taskId) => {
      const now = new Date();
      await db.update(task).set({ completedAt: now, updatedAt: now }).where(eq(task.id, taskId));
    },
    titleOf: async (taskId) => {
      const [row] = await db.select({ title: task.title }).from(task).where(eq(task.id, taskId));
      return row?.title;
    },
    parentFor: async (projectId, id) => {
      const [row] = await db
        .select({ id: task.id })
        .from(task)
        .where(and(eq(task.projectId, projectId), eq(task.id, id), isNull(task.parentId)));
      return row !== undefined;
    },
    canNest: async (projectId, number, parentId) => {
      const [moving] = await db
        .select({ id: task.id })
        .from(task)
        .where(and(eq(task.projectId, projectId), eq(task.number, number)));
      if (!moving || moving.id === parentId) {
        return false;
      }
      const children = await db
        .select({ id: task.id })
        .from(task)
        .where(eq(task.parentId, moving.id))
        .limit(1);
      return children.length === 0;
    },
  };
}
