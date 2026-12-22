import {
  and,
  eq,
  inArray,
  isNotNull,
  or,
  project,
  projectMember,
  projectTeam,
  sql,
  task,
  taskAssignee,
  taskCollaborator,
  taskNumber,
  taskProject,
  teamMember,
  type Database,
} from "@devidian/db";

export interface TaskPlace {
  id: string;
  projectId: string;
  parentId: string | null;
  number: number;
}

export interface TaskAccessRepository {
  // Which of these tasks the user can open.
  visible: (userId: string, taskIds: string[]) => Promise<Set<string>>;
  byRef: (key: string, number: number) => Promise<TaskPlace | undefined>;
  byId: (taskId: string) => Promise<TaskPlace | undefined>;
  // Every project the task is in, its own first.
  projectIds: (taskId: string) => Promise<string[]>;
  // Whose own tasks the project holds; undefined for a project people work in together.
  ownerOf: (projectId: string) => Promise<string | undefined>;
}

const place = {
  id: task.id,
  projectId: task.projectId,
  parentId: task.parentId,
  number: task.number,
};

// A task opens for whoever sees one of its projects, for collaborators who were added, and for everyone when it
// is public. Assignees need this only for a task without a project. Subtasks follow their task.
export function createTaskAccessRepository(db: Database): TaskAccessRepository {
  async function visibleRoots(userId: string, rootIds: string[]) {
    const direct = db
      .select({ id: projectMember.projectId })
      .from(projectMember)
      .where(eq(projectMember.userId, userId));
    const throughTeam = db
      .select({ id: projectTeam.projectId })
      .from(projectTeam)
      .innerJoin(teamMember, eq(teamMember.teamId, projectTeam.teamId))
      .where(eq(teamMember.userId, userId));
    const linked = db
      .select({ id: taskProject.taskId })
      .from(taskProject)
      .where(
        or(inArray(taskProject.projectId, direct), inArray(taskProject.projectId, throughTeam)),
      );
    const following = db
      .select({ id: taskCollaborator.taskId })
      .from(taskCollaborator)
      .where(and(eq(taskCollaborator.userId, userId), taskCollaborator.grantsAccess));
    const assigned = db
      .select({ id: taskAssignee.taskId })
      .from(taskAssignee)
      .where(eq(taskAssignee.userId, userId));
    const rows = await db
      .select({ id: task.id })
      .from(task)
      .innerJoin(project, eq(project.id, task.projectId))
      .where(
        and(
          inArray(task.id, rootIds),
          or(
            task.isPublic,
            inArray(task.projectId, direct),
            inArray(task.projectId, throughTeam),
            inArray(task.id, linked),
            inArray(task.id, following),
            and(isNotNull(project.ownerId), inArray(task.id, assigned)),
          ),
        ),
      );
    return new Set(rows.map((row) => row.id));
  }

  return {
    visible: async (userId, taskIds) => {
      if (taskIds.length === 0) {
        return new Set();
      }
      const rows = await db
        .select({ id: task.id, rootId: sql<string>`coalesce(${task.parentId}, ${task.id})` })
        .from(task)
        .where(inArray(task.id, taskIds));
      // A subtask can also be opened by itself, by someone it is assigned to.
      const own = await visibleRoots(userId, taskIds);
      const roots = await visibleRoots(userId, [...new Set(rows.map((row) => row.rootId))]);
      return new Set(
        rows.filter((row) => own.has(row.id) || roots.has(row.rootId)).map((r) => r.id),
      );
    },
    byRef: async (key, number) => {
      const [row] = await db
        .select(place)
        .from(task)
        .innerJoin(project, eq(project.id, task.projectId))
        .where(and(eq(project.key, key.toUpperCase()), eq(task.number, number)));
      if (row) {
        return row;
      }
      // A link from before the task moved to another project still opens it.
      const [moved] = await db
        .select(place)
        .from(taskNumber)
        .innerJoin(task, eq(task.id, taskNumber.taskId))
        .innerJoin(project, eq(project.id, taskNumber.projectId))
        .where(and(eq(project.key, key.toUpperCase()), eq(taskNumber.number, number)));
      return moved;
    },
    byId: async (taskId) => {
      const [row] = await db.select(place).from(task).where(eq(task.id, taskId));
      return row;
    },
    ownerOf: async (projectId) => {
      const [row] = await db
        .select({ ownerId: project.ownerId })
        .from(project)
        .where(eq(project.id, projectId));
      return row?.ownerId ?? undefined;
    },
    projectIds: async (taskId) => {
      const [own] = await db.select(place).from(task).where(eq(task.id, taskId));
      const linked = await db
        .select({ id: taskProject.projectId })
        .from(taskProject)
        .where(eq(taskProject.taskId, own?.parentId ?? taskId));
      return [own?.projectId ?? [], ...linked.map((row) => row.id)].flat();
    },
  };
}
