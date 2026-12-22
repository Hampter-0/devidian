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

export interface TaskSocialRepository {
  collaborators: People;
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
  function people(table: typeof taskCollaborator | typeof taskLike): People {
    return {
      add: async (taskId, userId) => {
        await db.insert(table).values({ taskId, userId }).onConflictDoNothing();
      },
      remove: async (taskId, userId) => {
        await db.delete(table).where(and(eq(table.taskId, taskId), eq(table.userId, userId)));
      },
    };
  }

  return {
    collaborators: people(taskCollaborator),
    likes: people(taskLike),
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
          const rows = await tx
            .select({ userId: table.userId })
            .from(table)
            .where(eq(table.taskId, fromId));
          if (rows.length > 0) {
            const values = rows.map((row) => ({ taskId: intoId, userId: row.userId }));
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
