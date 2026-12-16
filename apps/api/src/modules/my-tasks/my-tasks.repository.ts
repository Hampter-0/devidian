import {
  and,
  eq,
  inArray,
  label,
  myTaskPlace,
  project,
  projectMember,
  section,
  task,
  type Database,
} from "@devidian/db";
import { DEFAULT_LABELS } from "@devidian/shared";

// Tasks without a section sit on top, so newly assigned ones show first.
const PERSONAL_SECTIONS = ["Do today", "Do next week", "Do later"];

export interface Place {
  sectionId: string | null;
  position: number;
}

export interface MyTasksRepository {
  // The project that holds the user's own tasks, made the first time it is needed.
  personalFor: (userId: string) => Promise<{ id: string; key: string }>;
  places: (userId: string, taskIds: string[]) => Promise<Map<string, Place>>;
  // Whether the task is in one of these projects.
  inProjects: (taskId: string, projectIds: string[]) => Promise<boolean>;
  place: (userId: string, taskId: string, place: Place) => Promise<void>;
}

export function createMyTasksRepository(db: Database): MyTasksRepository {
  return {
    personalFor: async (userId) => {
      const [found] = await db
        .select({ id: project.id, key: project.key })
        .from(project)
        .where(eq(project.ownerId, userId));
      if (found) {
        return found;
      }
      // Task ids and URLs need a key; the user id makes it unique.
      const key = `MY${userId.replaceAll("-", "").slice(0, 8).toUpperCase()}`;
      return db.transaction(async (tx) => {
        const [row] = await tx
          .insert(project)
          .values({ key, name: "My tasks", color: "#7c5cff", ownerId: userId, createdById: userId })
          .returning({ id: project.id, key: project.key });
        if (!row) {
          throw new Error("Could not make the personal project");
        }
        await tx.insert(projectMember).values({ projectId: row.id, userId });
        await tx.insert(section).values(
          PERSONAL_SECTIONS.map((name, index) => ({
            projectId: row.id,
            name,
            position: index + 1,
          })),
        );
        await tx
          .insert(label)
          .values(DEFAULT_LABELS.map((preset) => ({ projectId: row.id, ...preset })));
        return row;
      });
    },
    places: async (userId, taskIds) => {
      if (taskIds.length === 0) {
        return new Map();
      }
      const rows = await db
        .select()
        .from(myTaskPlace)
        .where(and(eq(myTaskPlace.userId, userId), inArray(myTaskPlace.taskId, taskIds)));
      return new Map(
        rows.map(({ taskId, sectionId, position }) => [taskId, { sectionId, position }]),
      );
    },
    inProjects: async (taskId, projectIds) => {
      if (projectIds.length === 0) {
        return false;
      }
      const [row] = await db
        .select({ id: task.id })
        .from(task)
        .where(and(eq(task.id, taskId), inArray(task.projectId, projectIds)));
      return row !== undefined;
    },
    place: async (userId, taskId, place) => {
      await db
        .insert(myTaskPlace)
        .values({ userId, taskId, ...place })
        .onConflictDoUpdate({ target: [myTaskPlace.userId, myTaskPlace.taskId], set: place });
    },
  };
}
