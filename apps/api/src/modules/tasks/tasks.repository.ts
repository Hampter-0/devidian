import {
  and,
  asc,
  eq,
  inArray,
  isNotNull,
  isNull,
  or,
  project,
  sql,
  task,
  taskAssignee,
  type Database,
} from "@devidian/db";
import type { CreateTaskInput, Task, TaskFilter, UpdateTaskInput } from "@devidian/shared";
import { numberNewTask } from "../fields/field-numbers.js";
import { fieldsByTask } from "../fields/task-fields.js";
import { assigneesByTask, setAssignees } from "./task-assignees.js";
import { labelsByTask, setLabels } from "./task-labels.js";
import { taskColumns, toTask, type TaskRow } from "./task-row.js";

export interface TasksRepository {
  list: (projectId: string, filter: TaskFilter) => Promise<Task[]>;
  find: (projectId: string, number: number) => Promise<Task | undefined>;
  // Tasks and subtasks assigned to the user in these projects, soonest due date first.
  assignedTo: (userId: string, projectIds: string[], filter: TaskFilter) => Promise<Task[]>;
  create: (projectId: string, input: CreateTaskInput, createdById: string) => Promise<Task>;
  update: (
    projectId: string,
    number: number,
    changes: UpdateTaskInput,
  ) => Promise<Task | undefined>;
  remove: (projectId: string, number: number) => Promise<boolean>;
  // Whether a task of this project can get subtasks: it isn't one itself.
  parentFor: (projectId: string, id: string) => Promise<boolean>;
  // Whether the task can go under that parent: not itself, and it has no subtasks of its own.
  canNest: (projectId: string, number: number, parentId: string) => Promise<boolean>;
}

// Subtasks always come along, so a task's panel shows all of them whatever the list shows.
function filterCondition(filter: TaskFilter) {
  if (filter === "incomplete") {
    return or(isNotNull(task.parentId), isNull(task.completedAt));
  }
  if (filter === "completed") {
    return or(isNotNull(task.parentId), isNotNull(task.completedAt));
  }
  return undefined;
}

function completionCondition(filter: TaskFilter) {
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
    const ids = rows.map((row) => row.id);
    const [assignees, labels, fields] = await Promise.all([
      assigneesByTask(db, ids),
      labelsByTask(db, ids),
      fieldsByTask(db, rows),
    ]);
    return rows.map((row) =>
      toTask(row, assignees.get(row.id) ?? [], labels.get(row.id) ?? [], fields.get(row.id)),
    );
  }

  async function find(projectId: string, number: number) {
    const rows = await db
      .select(taskColumns)
      .from(task)
      .innerJoin(project, eq(project.id, task.projectId))
      .where(and(eq(task.projectId, projectId), eq(task.number, number)));
    const [found] = await withAssignees(rows);
    return found;
  }

  return {
    find,
    list: async (projectId, filter) => {
      const rows = await db
        .select(taskColumns)
        .from(task)
        .innerJoin(project, eq(project.id, task.projectId))
        .where(and(eq(task.projectId, projectId), filterCondition(filter)))
        .orderBy(asc(task.position));
      return withAssignees(rows);
    },
    assignedTo: async (userId, projectIds, filter) => {
      if (projectIds.length === 0) {
        return [];
      }
      const assigned = db
        .select({ id: taskAssignee.taskId })
        .from(taskAssignee)
        .where(eq(taskAssignee.userId, userId));
      // The subtasks of assigned tasks come along, so their panel shows all of them.
      const rows = await db
        .select(taskColumns)
        .from(task)
        .innerJoin(project, eq(project.id, task.projectId))
        .where(
          and(
            inArray(task.projectId, projectIds),
            or(inArray(task.id, assigned), inArray(task.parentId, assigned)),
            completionCondition(filter),
          ),
        )
        .orderBy(sql`${task.dueDate} asc nulls last`, asc(task.position));
      return withAssignees(rows);
    },
    create: async (projectId, { title, sectionId, parentId }, createdById) => {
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
            parentId,
            createdById,
            number: counter?.number ?? 1,
            position: (last?.position ?? 0) + 1,
          })
          .returning({ id: task.id, number: task.number });
        if (!row) {
          throw new Error("Could not create the task");
        }
        await numberNewTask(tx, projectId, row.id);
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
