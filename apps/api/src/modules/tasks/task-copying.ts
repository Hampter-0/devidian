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
  taskReminder,
} from "@devidian/db";
import type { DuplicatePart } from "@devidian/shared";
import { numberNewTask } from "../fields/field-numbers.js";
import { copyFiles } from "./copy-files.js";
import { follow } from "./task-followers.js";
import { endPosition, nextNumber, type Writer } from "./task-numbering.js";

export type TaskRow = typeof task.$inferSelect;
type NewTask = typeof task.$inferInsert;

interface Copying {
  title: string;
  parentId: string | null;
  include: DuplicatePart[];
  userId: string;
  // Takes along when people want to be reminded.
  reminders?: boolean;
  // What is different from the source, besides what isn't included.
  changes?: (source: TaskRow) => Partial<NewTask>;
}

async function insertCopy(tx: Writer, source: TaskRow, copying: Copying) {
  const { title, parentId, include, userId, changes } = copying;
  const values: NewTask = {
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
  if (include.includes("dates")) {
    values.dueDate = source.dueDate;
    values.startDate = source.startDate;
    values.dueTime = source.dueTime;
    values.startTime = source.startTime;
    values.repeat = source.repeat;
  }
  const [row] = await tx
    .insert(task)
    .values({ ...values, ...changes?.(source) })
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
    if (table === taskAssignee && !include.includes("collaborators")) {
      await follow(
        tx,
        taskId,
        rows.map((row) => row.userId),
      );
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

async function copyReminders(tx: Writer, fromId: string, taskId: string, { reminders }: Copying) {
  if (!reminders) {
    return;
  }
  const rows = await tx.select().from(taskReminder).where(eq(taskReminder.taskId, fromId));
  if (rows.length > 0) {
    await tx.insert(taskReminder).values(rows.map((row) => ({ ...row, taskId })));
  }
}

// Copies a task with what `include` names, its subtasks too.
export async function copyTree(tx: Writer, source: TaskRow, copying: Copying) {
  const { include } = copying;
  const made = await insertCopy(tx, source, copying);
  await copyPeople(tx, source.id, made.id, include);
  await copyLinks(tx, source.id, made.id, include);
  await copyFiles(tx, source, made.id, include);
  await copyReminders(tx, source.id, made.id, copying);
  if (!include.includes("subtasks")) {
    return made;
  }
  const subtasks = await tx
    .select()
    .from(task)
    .where(eq(task.parentId, source.id))
    .orderBy(asc(task.position));
  for (const subtask of subtasks) {
    const under = { ...copying, title: subtask.title, parentId: made.id };
    const child = await insertCopy(tx, subtask, under);
    await copyPeople(tx, subtask.id, child.id, include);
    await copyLinks(tx, subtask.id, child.id, include);
    await copyFiles(tx, subtask, child.id, include);
    await copyReminders(tx, subtask.id, child.id, copying);
  }
  return made;
}
