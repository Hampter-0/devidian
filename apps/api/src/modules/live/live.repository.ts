import {
  eq,
  inArray,
  note,
  or,
  project,
  sql,
  task,
  taskAttachment,
  taskProject,
  taskStory,
  type Database,
} from "@devidian/db";

export function createLiveRepository(db: Database) {
  return {
    // The keys of every project these tasks are in; a subtask is where its task is.
    keysOf: async (taskIds: string[]) => {
      if (taskIds.length === 0) {
        return [];
      }
      const roots = db
        .select({ id: sql<string>`coalesce(${task.parentId}, ${task.id})` })
        .from(task)
        .where(inArray(task.id, taskIds));
      const own = db.select({ id: task.projectId }).from(task).where(inArray(task.id, taskIds));
      const linked = db
        .select({ id: taskProject.projectId })
        .from(taskProject)
        .where(inArray(taskProject.taskId, roots));
      const rows = await db
        .select({ key: project.key })
        .from(project)
        .where(or(inArray(project.id, own), inArray(project.id, linked)));
      return rows.map(({ key }) => key);
    },
    taskOfStory: async (storyId: string) => {
      const [row] = await db
        .select({ id: taskStory.taskId })
        .from(taskStory)
        .where(eq(taskStory.id, storyId));
      return row?.id;
    },
    taskOfAttachment: async (attachmentId: string) => {
      const [row] = await db
        .select({ id: taskAttachment.taskId })
        .from(taskAttachment)
        .where(eq(taskAttachment.id, attachmentId));
      return row?.id;
    },
    note: async (noteId: string) => {
      const [row] = await db
        .select({ vaultId: note.vaultId, folderId: note.folderId, noteId: note.id })
        .from(note)
        .where(eq(note.id, noteId));
      return row;
    },
  };
}

export type LiveRepository = ReturnType<typeof createLiveRepository>;
