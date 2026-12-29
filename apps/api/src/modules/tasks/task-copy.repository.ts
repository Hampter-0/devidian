import { and, eq, isNotNull, isNull, sprint, sql, task, type Database } from "@devidian/db";
import type { DuplicatePart, DuplicateTaskInput } from "@devidian/shared";
import { copyTree, type TaskRow } from "./task-copying.js";
import { shiftedDates, type NextRound } from "./task-dates.js";
import { follow } from "./task-followers.js";
import type { Writer } from "./task-numbering.js";

export interface TaskCopyRepository {
  // Makes a copy in the same project and gives its number there.
  copy: (taskId: string, input: DuplicateTaskInput, userId: string) => Promise<number | undefined>;
  // Hands the repeating over to an open copy with the next dates, right above the task, and gives
  // its id.
  repeat: (taskId: string, round: NextRound, userId: string) => Promise<string | undefined>;
}

// What the next round of a repeating task takes along; what it waited for is over.
const NEXT_ROUND: DuplicatePart[] = [
  "description",
  "assignees",
  "subtasks",
  "attachments",
  "labels",
  "collaborators",
  "projects",
  "dates",
  "parent",
];

function parentOf(source: TaskRow, include: DuplicatePart[]) {
  if (include.includes("parent")) {
    return source.parentId;
  }
  return null;
}

// Halfway to the task above it in its project.
async function positionAbove(tx: Writer, source: TaskRow) {
  const [above] = await tx
    .select({ position: sql<number>`coalesce(max(${task.position}), ${source.position} - 1)` })
    .from(task)
    .where(and(eq(task.projectId, source.projectId), sql`${task.position} < ${source.position}`));
  return ((above?.position ?? source.position - 1) + source.position) / 2;
}

// A copy goes along in a sprint that isn't over yet.
async function copySprint(tx: Writer, source: TaskRow, taskId: string) {
  if (!source.sprintId || source.parentId) {
    return;
  }
  const [open] = await tx
    .select({ id: sprint.id })
    .from(sprint)
    .where(and(eq(sprint.id, source.sprintId), isNull(sprint.completedAt)));
  if (open) {
    await tx.update(task).set({ sprintId: open.id }).where(eq(task.id, taskId));
  }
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
        const made = await copyTree(tx, source, { title, parentId, include, userId });
        await copySprint(tx, source, made.id);
        await follow(tx, made.id, [userId]);
        return made.number;
      }),
    repeat: (taskId, { repeat, days }, userId) =>
      db.transaction(async (tx) => {
        // Two people completing it at once still leave one copy.
        const [source] = await tx
          .update(task)
          .set({ repeat: null })
          .where(and(eq(task.id, taskId), isNotNull(task.repeat)))
          .returning();
        if (!source) {
          return undefined;
        }
        const { title, parentId } = source;
        const changes = (row: TaskRow) => ({
          ...shiftedDates(row, days),
          isPublic: row.isPublic,
        });
        const made = await copyTree(tx, source, {
          title,
          parentId,
          include: NEXT_ROUND,
          reminders: true,
          userId,
          changes,
        });
        await tx
          .update(task)
          .set({ repeat, position: await positionAbove(tx, source) })
          .where(eq(task.id, made.id));
        return made.id;
      }),
  };
}
