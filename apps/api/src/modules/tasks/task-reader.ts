import {
  and,
  asc,
  eq,
  inArray,
  isNotNull,
  isNull,
  ne,
  or,
  project,
  sql,
  task,
  taskAssignee,
  taskProject,
  type Database,
} from "@devidian/db";
import type { Task, TaskFilter } from "@devidian/shared";
import { fieldsByTask } from "../fields/task-fields.js";
import { assigneesByTask } from "./task-assignees.js";
import { extrasByTask } from "./task-extras.js";
import { labelsByTask } from "./task-labels.js";
import { taskColumns, toTask, type TaskRow } from "./task-row.js";

export interface TaskReader {
  list: (projectId: string, filter: TaskFilter) => Promise<Task[]>;
  find: (projectId: string, number: number) => Promise<Task | undefined>;
  // Tasks and subtasks assigned to the user outside their own project, soonest due date first.
  assignedTo: (userId: string, filter: TaskFilter) => Promise<Task[]>;
  // Of these projects, also when it is another project's own task; each task once.
  inProjects: (projectIds: string[], filter: TaskFilter) => Promise<Task[]>;
  subtasks: (parentId: string) => Promise<Task[]>;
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

// Reads tasks with everything around them: people, labels, custom fields and links.
export function createTaskReader(db: Database): TaskReader {
  async function withAssignees(rows: TaskRow[]) {
    const ids = rows.map((row) => row.id);
    // A subtask is in its task's projects.
    const rootIds = rows.map((row) => row.parentId ?? row.id);
    const [assignees, labels, extras] = await Promise.all([
      assigneesByTask(db, ids),
      labelsByTask(db, ids),
      extrasByTask(db, [...new Set([...ids, ...rootIds])]),
    ]);
    const keysOf = (row: TaskRow) =>
      (extras.get(row.parentId ?? row.id)?.projects ?? []).map(({ key }) => key);
    const fields = await fieldsByTask(
      db,
      rows.map((row) => ({ ...row, projectKeys: [...new Set([row.projectKey, ...keysOf(row)])] })),
    );
    return rows.map((row) =>
      toTask(
        row,
        assignees.get(row.id) ?? [],
        labels.get(row.id) ?? [],
        fields.get(row.id),
        extras.get(row.id),
      ),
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
    // The project's own tasks and the ones it shares with others, those with their place in it.
    list: async (projectId, filter) => {
      const linked = db
        .select({ id: taskProject.taskId })
        .from(taskProject)
        .where(eq(taskProject.projectId, projectId));
      const position = sql<number>`coalesce(${taskProject.position}, ${task.position})`;
      const rows = await db
        .select({
          ...taskColumns,
          position,
          sectionId: sql<
            string | null
          >`case when ${taskProject.taskId} is null then ${task.sectionId} else ${taskProject.sectionId} end`,
        })
        .from(task)
        .innerJoin(project, eq(project.id, task.projectId))
        .leftJoin(
          taskProject,
          and(eq(taskProject.taskId, task.id), eq(taskProject.projectId, projectId)),
        )
        .where(
          and(
            or(
              eq(task.projectId, projectId),
              inArray(task.id, linked),
              inArray(task.parentId, linked),
            ),
            filterCondition(filter),
          ),
        )
        .orderBy(asc(position));
      return withAssignees(rows);
    },
    inProjects: async (projectIds, filter) => {
      const linked = db
        .select({ id: taskProject.taskId })
        .from(taskProject)
        .where(inArray(taskProject.projectId, projectIds));
      const rows = await db
        .select(taskColumns)
        .from(task)
        .innerJoin(project, eq(project.id, task.projectId))
        .where(
          and(
            or(
              inArray(task.projectId, projectIds),
              inArray(task.id, linked),
              inArray(task.parentId, linked),
            ),
            filterCondition(filter),
          ),
        )
        .orderBy(sql`${task.dueDate} asc nulls last`, asc(project.key), asc(task.position));
      return withAssignees(rows);
    },
    subtasks: async (parentId) => {
      const rows = await db
        .select(taskColumns)
        .from(task)
        .innerJoin(project, eq(project.id, task.projectId))
        .where(eq(task.parentId, parentId))
        .orderBy(asc(task.position));
      return withAssignees(rows);
    },
    assignedTo: async (userId, filter) => {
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
            or(isNull(project.ownerId), ne(project.ownerId, userId)),
            isNull(project.archivedAt),
            or(inArray(task.id, assigned), inArray(task.parentId, assigned)),
            completionCondition(filter),
          ),
        )
        .orderBy(sql`${task.dueDate} asc nulls last`, asc(task.position));
      return withAssignees(rows);
    },
  };
}
