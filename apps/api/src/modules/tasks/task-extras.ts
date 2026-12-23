import {
  and,
  asc,
  eq,
  inArray,
  isNull,
  project,
  sprint,
  sql,
  task,
  taskCollaborator,
  taskDependency,
  taskLike,
  taskProject,
  taskStory,
  user,
  type Database,
} from "@devidian/db";
import { filesByTask, type TaskFiles } from "../attachments/attachment-rows.js";
import type { Person, Task, TaskLink, TaskSprint } from "@devidian/shared";
import { sprintColumns, sprintState } from "../sprints/sprint-row.js";

export interface TaskExtras extends Pick<
  Task,
  "projects" | "sprint" | "collaborators" | "likes" | "commentCount" | "blockedBy" | "blocking"
> {
  files: TaskFiles;
}

function grouped<T>(rows: { taskId: string; item: T }[]) {
  const byTask = new Map<string, T[]>();
  for (const { taskId, item } of rows) {
    byTask.set(taskId, [...(byTask.get(taskId) ?? []), item]);
  }
  return byTask;
}

const projectColumns = { key: project.key, name: project.name, color: project.color };

// Its own project, then the others in the order they were added; a personal one isn't shown.
async function projectsByTask(db: Database, ids: string[]) {
  const own = await db
    .select({ taskId: task.id, item: { ...projectColumns, sectionId: task.sectionId } })
    .from(task)
    .innerJoin(project, eq(project.id, task.projectId))
    .where(and(inArray(task.id, ids), isNull(project.ownerId)));
  const linked = await db
    .select({
      taskId: taskProject.taskId,
      item: { ...projectColumns, sectionId: taskProject.sectionId },
    })
    .from(taskProject)
    .innerJoin(project, eq(project.id, taskProject.projectId))
    .where(inArray(taskProject.taskId, ids))
    .orderBy(asc(taskProject.createdAt));
  return grouped([...own, ...linked]);
}

async function sprintsByTask(db: Database, ids: string[]) {
  const rows = await db
    .select({ taskId: task.id, sprint: sprintColumns })
    .from(task)
    .innerJoin(sprint, eq(sprint.id, task.sprintId))
    .where(inArray(task.id, ids));
  return new Map<string, TaskSprint>(
    rows.map(({ taskId, sprint: { id, name, startDate, endDate, ...times } }) => [
      taskId,
      { id, name, startDate, endDate, state: sprintState(times) },
    ]),
  );
}

async function collaboratorsByTask(db: Database, ids: string[]) {
  const rows = await db
    .select({
      taskId: taskCollaborator.taskId,
      item: { id: user.id, name: user.name, image: user.image },
    })
    .from(taskCollaborator)
    .innerJoin(user, eq(user.id, taskCollaborator.userId))
    .where(inArray(taskCollaborator.taskId, ids))
    .orderBy(asc(taskCollaborator.createdAt));
  return grouped<Person>(rows);
}

async function likesByTask(db: Database, ids: string[]) {
  const rows = await db
    .select({ taskId: taskLike.taskId, item: taskLike.userId })
    .from(taskLike)
    .where(inArray(taskLike.taskId, ids))
    .orderBy(asc(taskLike.createdAt));
  return grouped(rows);
}

async function commentsByTask(db: Database, ids: string[]) {
  const rows = await db
    .select({ taskId: taskStory.taskId, total: sql<number>`count(*)::int` })
    .from(taskStory)
    .where(and(inArray(taskStory.taskId, ids), eq(taskStory.kind, "comment")))
    .groupBy(taskStory.taskId);
  return new Map(rows.map((row) => [row.taskId, row.total]));
}

export const linkColumns = {
  id: task.id,
  projectKey: project.key,
  number: task.number,
  title: task.title,
  completedAt: task.completedAt,
  projectName: project.name,
  ownerId: project.ownerId,
};

interface LinkRow extends Omit<TaskLink, "completed"> {
  completedAt: Date | null;
  ownerId: string | null;
}

export function toLink({ completedAt, ownerId, projectName, ...row }: LinkRow): TaskLink {
  const link = { ...row, completed: completedAt !== null, projectName };
  if (ownerId) {
    link.projectName = "";
  }
  return link;
}

export function selectLinks(db: Database) {
  return db.select(linkColumns).from(task).innerJoin(project, eq(project.id, task.projectId));
}

const sides = {
  blockedBy: { own: taskDependency.blockedId, other: taskDependency.blockingId },
  blocking: { own: taskDependency.blockingId, other: taskDependency.blockedId },
};

async function linksByTask(db: Database, ids: string[], side: keyof typeof sides) {
  const { own, other } = sides[side];
  const rows = await db
    .select({ taskId: sql<string>`${own}`, ...linkColumns })
    .from(taskDependency)
    .innerJoin(task, eq(task.id, other))
    .innerJoin(project, eq(project.id, task.projectId))
    .where(inArray(own, ids))
    .orderBy(asc(task.createdAt));
  return grouped(rows.map(({ taskId, ...row }) => ({ taskId, item: toLink(row) })));
}

export async function extrasByTask(db: Database, ids: string[]) {
  const byTask = new Map<string, TaskExtras>();
  if (ids.length === 0) {
    return byTask;
  }
  const [projects, sprints, collaborators, likes, comments, files, blockedBy, blocking] =
    await Promise.all([
      projectsByTask(db, ids),
      sprintsByTask(db, ids),
      collaboratorsByTask(db, ids),
      likesByTask(db, ids),
      commentsByTask(db, ids),
      filesByTask(db, ids),
      linksByTask(db, ids, "blockedBy"),
      linksByTask(db, ids, "blocking"),
    ]);
  for (const id of ids) {
    byTask.set(id, {
      projects: projects.get(id) ?? [],
      sprint: sprints.get(id) ?? null,
      collaborators: collaborators.get(id) ?? [],
      likes: likes.get(id) ?? [],
      commentCount: comments.get(id) ?? 0,
      files: files.get(id) ?? { count: 0, images: [] },
      blockedBy: blockedBy.get(id) ?? [],
      blocking: blocking.get(id) ?? [],
    });
  }
  return byTask;
}
