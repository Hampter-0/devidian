import {
  asc,
  eq,
  or,
  task,
  taskAssignee,
  taskCollaborator,
  taskDependency,
  taskFieldValue,
  taskLabel,
  taskProject,
  type Database,
} from "@devidian/db";
import type { DuplicatePart, DuplicateTaskInput } from "@devidian/shared";
import { numberNewTask } from "../fields/field-numbers.js";
import { endPosition, nextNumber, type Writer } from "./task-numbering.js";

export interface TaskCopyRepository {
  // Makes a copy in the same project and gives its number there.
  copy: (taskId: string, input: DuplicateTaskInput, userId: string) => Promise<number | undefined>;
}

type TaskRow = typeof task.$inferSelect;

interface Copying {
  title: string;
  parentId: string | null;
  include: DuplicatePart[];
  userId: string;
}

async function insertCopy(tx: Writer, source: TaskRow, copying: Copying) {
  const { title, parentId, include, userId } = copying;
  const values: typeof task.$inferInsert = {
    projectId: source.projectId,
    number: await nextNumber(tx, source.projectId),
    sectionId: source.sectionId,
    position: await endPosition(tx, source.projectId),
    parentId,
    title,
    priority: source.priority,
    estimate: source.estimate,
    type: source.type,
    createdById: userId,
  };
  if (include.includes("description")) {
    values.description = source.description;
  }
  if (include.includes("dates")) {
    values.dueDate = source.dueDate;
    values.startDate = source.startDate;
  }
  const [row] = await tx
    .insert(task)
    .values(values)
    .returning({ id: task.id, number: task.number });
  if (!row) {
    throw new Error("Could not copy the task");
  }
  await numberNewTask(tx, source.projectId, row.id);
  return row;
}

async function copyPeople(tx: Writer, fromId: string, taskId: string, include: DuplicatePart[]) {
  const tables = [
    { part: "assignees", table: taskAssignee },
    { part: "collaborators", table: taskCollaborator },
  ] as const;
  for (const { table } of tables.filter(({ part }) => include.includes(part))) {
    const rows = await tx.select().from(table).where(eq(table.taskId, fromId));
    if (rows.length > 0) {
      await tx.insert(table).values(rows.map((row) => ({ ...row, taskId })));
    }
  }
}

async function copyLinks(tx: Writer, fromId: string, taskId: string, include: DuplicatePart[]) {
  const labels = await tx.select().from(taskLabel).where(eq(taskLabel.taskId, fromId));
  if (include.includes("labels") && labels.length > 0) {
    await tx.insert(taskLabel).values(labels.map((row) => ({ ...row, taskId })));
  }
  const projects = await tx.select().from(taskProject).where(eq(taskProject.taskId, fromId));
  if (include.includes("projects") && projects.length > 0) {
    await tx.insert(taskProject).values(projects.map((row) => ({ ...row, taskId })));
  }
  const values = await tx.select().from(taskFieldValue).where(eq(taskFieldValue.taskId, fromId));
  if (values.length > 0) {
    // An ID field already gave the copy a number of its own.
    await tx
      .insert(taskFieldValue)
      .values(values.map((row) => ({ ...row, taskId })))
      .onConflictDoNothing();
  }
  const waits = await tx
    .select()
    .from(taskDependency)
    .where(or(eq(taskDependency.blockedId, fromId), eq(taskDependency.blockingId, fromId)));
  if (include.includes("dependencies") && waits.length > 0) {
    await tx.insert(taskDependency).values(waits.map((row) => replaced(row, fromId, taskId)));
  }
}

function replaced(row: typeof taskDependency.$inferSelect, fromId: string, toId: string) {
  if (row.blockedId === fromId) {
    return { ...row, blockedId: toId };
  }
  return { ...row, blockingId: toId };
}

function parentOf(source: TaskRow, include: DuplicatePart[]) {
  if (include.includes("parent")) {
    return source.parentId;
  }
  return null;
}

export function createTaskCopyRepository(db: Database): TaskCopyRepository {
  return {
    copy: (taskId, { title, include }, userId) =>
      db.transaction(async (tx) => {
        const [source] = await tx.select().from(task).where(eq(task.id, taskId));
        if (!source) {
          return undefined;
        }
        const parentId = parentOf(source, include);
        const made = await insertCopy(tx, source, { title, parentId, include, userId });
        await copyPeople(tx, taskId, made.id, include);
        await copyLinks(tx, taskId, made.id, include);
        if (!include.includes("subtasks")) {
          return made.number;
        }
        const subtasks = await tx
          .select()
          .from(task)
          .where(eq(task.parentId, taskId))
          .orderBy(asc(task.position));
        for (const subtask of subtasks) {
          const copying = { title: subtask.title, parentId: made.id, include, userId };
          const child = await insertCopy(tx, subtask, copying);
          await copyPeople(tx, subtask.id, child.id, include);
        }
        return made.number;
      }),
  };
}
