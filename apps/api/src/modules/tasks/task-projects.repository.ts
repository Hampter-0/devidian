import {
  and,
  asc,
  eq,
  inArray,
  label,
  task,
  taskAssignee,
  taskLabel,
  taskProject,
  type Database,
} from "@devidian/db";
import type { PlaceTaskInput } from "@devidian/shared";
import { numberNewTask } from "../fields/field-numbers.js";
import { endPosition, numberIn, rememberNumber, type Writer } from "./task-numbering.js";

interface LinkedPlace extends PlaceTaskInput {
  projectId: string;
}

export interface TaskProjectsRepository {
  // Makes this the task's own project, which its number and labels belong to.
  rehome: (taskId: string, projectId: string, place?: PlaceTaskInput) => Promise<void>;
  // The other projects it is in, first added first.
  links: (taskId: string) => Promise<LinkedPlace[]>;
  link: (taskId: string, projectId: string, place: Partial<PlaceTaskInput>) => Promise<void>;
  unlink: (taskId: string, projectId: string) => Promise<void>;
  // Its place in its own project.
  place: (taskId: string, place: Partial<PlaceTaskInput>) => Promise<void>;
  placeOf: (taskId: string) => Promise<PlaceTaskInput | undefined>;
  assign: (taskId: string, userId: string) => Promise<void>;
}

// Labels belong to a project, so the task gets the ones with the same names, new where needed.
async function carryLabels(tx: Writer, taskIds: string[], projectId: string) {
  const worn = await tx
    .select({ taskId: taskLabel.taskId, name: label.name, color: label.color })
    .from(taskLabel)
    .innerJoin(label, eq(label.id, taskLabel.labelId))
    .where(inArray(taskLabel.taskId, taskIds));
  if (worn.length === 0) {
    return;
  }
  const wanted = [...new Map(worn.map(({ name, color }) => [name, { name, color }])).values()];
  await tx
    .insert(label)
    .values(wanted.map((item) => ({ projectId, ...item })))
    .onConflictDoNothing();
  const names = wanted.map((item) => item.name);
  const labels = await tx
    .select({ id: label.id, name: label.name })
    .from(label)
    .where(and(eq(label.projectId, projectId), inArray(label.name, names)));
  const idOf = new Map(labels.map((item) => [item.name, item.id]));
  await tx.delete(taskLabel).where(inArray(taskLabel.taskId, taskIds));
  await tx
    .insert(taskLabel)
    .values(worn.map((item) => ({ taskId: item.taskId, labelId: idOf.get(item.name) ?? "" })));
}

export function createTaskProjectsRepository(db: Database): TaskProjectsRepository {
  return {
    rehome: async (taskId, projectId, place) => {
      await db.transaction(async (tx) => {
        const at = place ?? { sectionId: null, position: await endPosition(tx, projectId) };
        const moving = await tx
          .select({ id: task.id, projectId: task.projectId, number: task.number })
          .from(task)
          .where(eq(task.id, taskId));
        const subtasks = await tx
          .select({ id: task.id, projectId: task.projectId, number: task.number })
          .from(task)
          .where(eq(task.parentId, taskId))
          .orderBy(asc(task.number));
        const all = [...moving, ...subtasks];
        for (const item of all) {
          await rememberNumber(tx, item.projectId, item.id, item.number);
          const number = await numberIn(tx, projectId, item.id);
          const values = { sectionId: null as string | null, projectId, number };
          await tx
            .update(task)
            .set({ ...values, updatedAt: new Date() })
            .where(eq(task.id, item.id));
          await numberNewTask(tx, projectId, item.id);
        }
        await tx.update(task).set(at).where(eq(task.id, taskId));
        await tx
          .delete(taskProject)
          .where(and(eq(taskProject.taskId, taskId), eq(taskProject.projectId, projectId)));
        await carryLabels(
          tx,
          all.map((item) => item.id),
          projectId,
        );
      });
    },
    links: (taskId) =>
      db
        .select({
          projectId: taskProject.projectId,
          sectionId: taskProject.sectionId,
          position: taskProject.position,
        })
        .from(taskProject)
        .where(eq(taskProject.taskId, taskId))
        .orderBy(asc(taskProject.createdAt)),
    link: async (taskId, projectId, { sectionId, position }) => {
      await db.transaction(async (tx) => {
        const end = position ?? (await endPosition(tx, projectId));
        const changes: Partial<PlaceTaskInput> = {};
        if (sectionId !== undefined) {
          changes.sectionId = sectionId;
          changes.position = end;
        }
        if (position !== undefined) {
          changes.position = position;
        }
        await tx
          .insert(taskProject)
          .values({ taskId, projectId, sectionId: sectionId ?? null, position: end })
          .onConflictDoUpdate({
            target: [taskProject.taskId, taskProject.projectId],
            set: { projectId, ...changes },
          });
        await numberNewTask(tx, projectId, taskId);
      });
    },
    unlink: async (taskId, projectId) => {
      await db
        .delete(taskProject)
        .where(and(eq(taskProject.taskId, taskId), eq(taskProject.projectId, projectId)));
    },
    place: async (taskId, { sectionId, position }) => {
      await db.transaction(async (tx) => {
        const [found] = await tx
          .select({ projectId: task.projectId })
          .from(task)
          .where(eq(task.id, taskId));
        const at = position ?? (await endPosition(tx, found?.projectId ?? ""));
        await tx.update(task).set({ sectionId, position: at }).where(eq(task.id, taskId));
      });
    },
    placeOf: async (taskId) => {
      const [row] = await db
        .select({ sectionId: task.sectionId, position: task.position })
        .from(task)
        .where(eq(task.id, taskId));
      return row;
    },
    assign: async (taskId, userId) => {
      await db.insert(taskAssignee).values({ taskId, userId }).onConflictDoNothing();
    },
  };
}
