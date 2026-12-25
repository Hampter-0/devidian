import {
  and,
  asc,
  eq,
  inArray,
  isNotNull,
  isNull,
  sprint,
  sql,
  task,
  taskStory,
  type Database,
} from "@devidian/db";
import type { CreateSprintInput, Sprint, UpdateSprintInput } from "@devidian/shared";
import { sprintColumns, toSprint } from "./sprint-row.js";

export interface SprintsRepository {
  // The active one, then the planned ones by start, then the completed ones, latest first.
  list: (projectId: string) => Promise<Sprint[]>;
  find: (projectId: string, id: string) => Promise<Sprint | undefined>;
  create: (projectId: string, input: CreateSprintInput) => Promise<Sprint>;
  update: (id: string, changes: UpdateSprintInput) => Promise<Sprint | undefined>;
  remove: (projectId: string, id: string) => Promise<boolean>;
  start: (projectId: string, id: string, days: UpdateSprintInput) => Promise<Sprint | undefined>;
  // Moves its open tasks on; undefined when it isn't active anymore.
  complete: (id: string, moveTo: Sprint | null, userId: string) => Promise<Sprint | undefined>;
  activeId: (projectId: string) => Promise<string | undefined>;
  isOpen: (projectId: string, id: string) => Promise<boolean>;
}

const isActive = and(isNotNull(sprint.startedAt), isNull(sprint.completedAt));

export function createSprintsRepository(db: Database): SprintsRepository {
  const inProject = (projectId: string, id: string) =>
    and(eq(sprint.projectId, projectId), eq(sprint.id, id));

  async function find(projectId: string, id: string) {
    const [row] = await db.select(sprintColumns).from(sprint).where(inProject(projectId, id));
    return row && toSprint(row);
  }

  async function activeId(projectId: string) {
    const [row] = await db
      .select({ id: sprint.id })
      .from(sprint)
      .where(and(eq(sprint.projectId, projectId), isActive));
    return row?.id;
  }

  return {
    find,
    activeId,
    list: async (projectId) => {
      const rows = await db
        .select(sprintColumns)
        .from(sprint)
        .where(eq(sprint.projectId, projectId))
        .orderBy(
          sql`${sprint.completedAt} desc nulls first`,
          sql`${sprint.startedAt} nulls last`,
          sql`${sprint.startDate} nulls last`,
          asc(sprint.createdAt),
        );
      return rows.map(toSprint);
    },
    create: async (projectId, { name, ...input }) => {
      const [made] = await db
        .select({ total: sql<number>`count(*)::int` })
        .from(sprint)
        .where(eq(sprint.projectId, projectId));
      const next = `Sprint ${String((made?.total ?? 0) + 1)}`;
      const [row] = await db
        .insert(sprint)
        .values({ projectId, name: name ?? next, ...input })
        .returning(sprintColumns);
      if (!row) {
        throw new Error("Could not create the sprint");
      }
      return toSprint(row);
    },
    update: async (id, changes) => {
      const [row] = await db
        .update(sprint)
        .set({ ...changes, updatedAt: new Date() })
        .where(eq(sprint.id, id))
        .returning(sprintColumns);
      return row && toSprint(row);
    },
    remove: async (projectId, id) => {
      const removed = await db
        .delete(sprint)
        .where(inProject(projectId, id))
        .returning({ id: sprint.id });
      return removed.length > 0;
    },
    start: (projectId, id, days) =>
      db.transaction(async (tx) => {
        // Starting twice at once waits here, so the second one finds the first.
        const all = await tx
          .select({ id: sprint.id, active: sql<boolean>`${isActive}` })
          .from(sprint)
          .where(eq(sprint.projectId, projectId))
          .for("update");
        if (all.some(({ active }) => active)) {
          return undefined;
        }
        const now = new Date();
        const [planned] = await tx
          .select({
            plannedTasks: sql<number>`count(*)::int`,
            plannedPoints: sql<number>`coalesce(sum(${task.estimate}), 0)::int`,
          })
          .from(task)
          .where(eq(task.sprintId, id));
        const [row] = await tx
          .update(sprint)
          .set({ ...days, ...planned, startedAt: now, updatedAt: now })
          .where(and(inProject(projectId, id), isNull(sprint.completedAt)))
          .returning(sprintColumns);
        return row && toSprint(row);
      }),
    complete: (id, moveTo, userId) =>
      db.transaction(async (tx) => {
        const now = new Date();
        const [row] = await tx
          .update(sprint)
          .set({ completedAt: now, updatedAt: now })
          .where(and(eq(sprint.id, id), isActive))
          .returning(sprintColumns);
        if (!row) {
          return undefined;
        }
        const moved = await tx
          .select({ id: task.id })
          .from(task)
          .where(and(eq(task.sprintId, id), isNull(task.completedAt)));
        if (moved.length > 0) {
          const ids = moved.map((item) => item.id);
          await tx
            .update(task)
            .set({ sprintId: moveTo?.id ?? null, updatedAt: now })
            .where(inArray(task.id, ids));
          const story = { authorId: userId, kind: "sprint" as const, text: moveTo?.name ?? "" };
          await tx.insert(taskStory).values(ids.map((taskId) => ({ taskId, ...story })));
        }
        return toSprint(row);
      }),
    isOpen: async (projectId, id) => {
      const found = await find(projectId, id);
      return found !== undefined && found.state !== "completed";
    },
  };
}
