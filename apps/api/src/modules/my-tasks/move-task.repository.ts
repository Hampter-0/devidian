import {
  and,
  asc,
  eq,
  inArray,
  myTaskPlace,
  notInArray,
  or,
  project,
  sql,
  task,
  taskAssignee,
  taskLabel,
  type Database,
} from "@devidian/db";
import { numberNewTask } from "../fields/field-numbers.js";
import type { Place } from "./my-tasks.repository.js";

type Writer = Parameters<Parameters<Database["transaction"]>[0]>[0];

export interface MovingTask {
  id: string;
  projectId: string;
  parentId: string | null;
  place: Place;
  // Everyone assigned to the task or one of its subtasks.
  assigneeIds: string[];
}

export interface Move {
  taskId: string;
  toProjectId: string;
  // Where the task goes in its new project; subtasks have no place of their own.
  place: Place | null;
  // Who may stay assigned; the others can't see the new project.
  keepAssigneeIds: string[];
  // Assigned to the task after the move, so it stays in their My tasks.
  addAssigneeId: string | null;
}

export interface MoveTaskRepository {
  find: (taskId: string) => Promise<MovingTask | undefined>;
  move: (move: Move) => Promise<void>;
  setPlace: (userId: string, taskId: string, place: Place | null) => Promise<void>;
}

async function nextNumber(tx: Writer, projectId: string) {
  const [counter] = await tx
    .update(project)
    .set({ taskCounter: sql`${project.taskCounter} + 1` })
    .where(eq(project.id, projectId))
    .returning({ number: project.taskCounter });
  return counter?.number ?? 1;
}

async function lastPosition(tx: Writer, projectId: string) {
  const [last] = await tx
    .select({ position: sql<number>`coalesce(max(${task.position}), 0)` })
    .from(task)
    .where(eq(task.projectId, projectId));
  return last?.position ?? 0;
}

export function createMoveTaskRepository(db: Database): MoveTaskRepository {
  return {
    find: async (taskId) => {
      const [row] = await db
        .select({
          id: task.id,
          projectId: task.projectId,
          parentId: task.parentId,
          sectionId: task.sectionId,
          position: task.position,
        })
        .from(task)
        .where(eq(task.id, taskId));
      if (!row) {
        return undefined;
      }
      const assignees = await db
        .selectDistinct({ userId: taskAssignee.userId })
        .from(taskAssignee)
        .innerJoin(task, eq(task.id, taskAssignee.taskId))
        .where(or(eq(task.id, taskId), eq(task.parentId, taskId)));
      const { sectionId, position, ...rest } = row;
      return {
        ...rest,
        place: { sectionId, position },
        assigneeIds: assignees.map((a) => a.userId),
      };
    },
    // Each task gets a new number in its new project; labels belong to the old one, so they go.
    move: async ({ taskId, toProjectId, place, keepAssigneeIds, addAssigneeId }) => {
      await db.transaction(async (tx) => {
        const subtasks = await tx
          .select({ id: task.id })
          .from(task)
          .where(eq(task.parentId, taskId))
          .orderBy(asc(task.number));
        const ids = [taskId, ...subtasks.map((subtask) => subtask.id)];
        let position = await lastPosition(tx, toProjectId);
        for (const id of ids) {
          position += 1;
          const values = { sectionId: null as string | null, position, updatedAt: new Date() };
          if (id === taskId && place) {
            Object.assign(values, place);
          }
          const number = await nextNumber(tx, toProjectId);
          await tx
            .update(task)
            .set({ ...values, projectId: toProjectId, number })
            .where(eq(task.id, id));
          await numberNewTask(tx, toProjectId, id);
        }
        await tx.delete(taskLabel).where(inArray(taskLabel.taskId, ids));
        await tx
          .delete(taskAssignee)
          .where(
            and(
              inArray(taskAssignee.taskId, ids),
              notInArray(taskAssignee.userId, keepAssigneeIds),
            ),
          );
        if (addAssigneeId) {
          await tx
            .insert(taskAssignee)
            .values({ taskId, userId: addAssigneeId })
            .onConflictDoNothing();
        }
      });
    },
    setPlace: async (userId, taskId, place) => {
      const where = and(eq(myTaskPlace.userId, userId), eq(myTaskPlace.taskId, taskId));
      if (!place) {
        await db.delete(myTaskPlace).where(where);
        return;
      }
      await db
        .insert(myTaskPlace)
        .values({ userId, taskId, ...place })
        .onConflictDoUpdate({ target: [myTaskPlace.userId, myTaskPlace.taskId], set: place });
    },
  };
}
