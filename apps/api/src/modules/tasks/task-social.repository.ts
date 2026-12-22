import {
  and,
  desc,
  eq,
  ilike,
  ne,
  or,
  task,
  taskCollaborator,
  taskDependency,
  taskLike,
  type Database,
} from "@devidian/db";
import type { TaskLink } from "@devidian/shared";
import { selectLinks, toLink } from "./task-extras.js";

interface People {
  add: (taskId: string, userId: string) => Promise<void>;
  remove: (taskId: string, userId: string) => Promise<void>;
}

interface Collaborators extends People {
  // Whether the person was already on the task.
  has: (taskId: string, userId: string) => Promise<boolean>;
}

export interface TaskSocialRepository {
  collaborators: Collaborators;
  likes: People;
  depend: (blockingId: string, blockedId: string) => Promise<void>;
  undepend: (blockingId: string, blockedId: string) => Promise<void>;
  // Tasks to link to, by name, newest first; more than needed, as some may not be visible.
  search: (query: string, exceptId: string | undefined) => Promise<TaskLink[]>;
  // Gives a task the collaborators, likes and dependencies of another one.
  absorb: (fromId: string, intoId: string) => Promise<void>;
}

const SEARCH_LIMIT = 200;
const NO_TASK = "00000000-0000-0000-0000-000000000000";

function withId(id: string, from: string, to: string) {
  if (id === from) {
    return to;
  }
  return id;
}

export function createTaskSocialRepository(db: Database): TaskSocialRepository {
  function one(table: typeof taskCollaborator | typeof taskLike, taskId: string, userId: string) {
    return and(eq(table.taskId, taskId), eq(table.userId, userId));
  }

  return {
    collaborators: {
      has: async (taskId, userId) => {
        const rows = await db
          .select({ userId: taskCollaborator.userId })
          .from(taskCollaborator)
          .where(one(taskCollaborator, taskId, userId));
        return rows.length > 0;
      },
      // Someone who already followed it can now also open it without the project.
      add: async (taskId, userId) => {
        await db
          .insert(taskCollaborator)
          .values({ taskId, userId })
          .onConflictDoUpdate({
            target: [taskCollaborator.taskId, taskCollaborator.userId],
            set: { grantsAccess: true },
          });
      },
      remove: async (taskId, userId) => {
        await db.delete(taskCollaborator).where(one(taskCollaborator, taskId, userId));
      },
    },
    likes: {
      add: async (taskId, userId) => {
        await db.insert(taskLike).values({ taskId, userId }).onConflictDoNothing();
      },
      remove: async (taskId, userId) => {
        await db.delete(taskLike).where(one(taskLike, taskId, userId));
      },
    },
    depend: async (blockingId, blockedId) => {
      await db.insert(taskDependency).values({ blockingId, blockedId }).onConflictDoNothing();
    },
    undepend: async (blockingId, blockedId) => {
      await db
        .delete(taskDependency)
        .where(
          and(eq(taskDependency.blockingId, blockingId), eq(taskDependency.blockedId, blockedId)),
        );
    },
    search: async (query, exceptId = NO_TASK) => {
      const name = ilike(task.title, `%${query.replace(/[\\%_]/g, "\\$&")}%`);
      const rows = await selectLinks(db)
        .where(and(name, ne(task.id, exceptId)))
        .orderBy(desc(task.updatedAt))
        .limit(SEARCH_LIMIT);
      return rows.map(toLink);
    },
    absorb: async (fromId, intoId) => {
      await db.transaction(async (tx) => {
        for (const table of [taskCollaborator, taskLike]) {
          const rows = await tx.select().from(table).where(eq(table.taskId, fromId));
          if (rows.length > 0) {
            const values = rows.map((row) => ({ ...row, taskId: intoId }));
            await tx.insert(table).values(values).onConflictDoNothing();
          }
        }
        const links = await tx
          .select()
          .from(taskDependency)
          .where(or(eq(taskDependency.blockingId, fromId), eq(taskDependency.blockedId, fromId)));
        const moved = links
          .map((link) => ({
            blockingId: withId(link.blockingId, fromId, intoId),
            blockedId: withId(link.blockedId, fromId, intoId),
          }))
          .filter((link) => link.blockingId !== link.blockedId);
        if (moved.length > 0) {
          await tx.insert(taskDependency).values(moved).onConflictDoNothing();
        }
      });
    },
  };
}
