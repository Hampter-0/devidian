import {
  and,
  asc,
  eq,
  inArray,
  ne,
  taskAttachment,
  storedFile,
  user,
  type Database,
  type SQL,
} from "@devidian/db";
import { fileType, type Attachment, type Task } from "@devidian/shared";

// Drafts stay out: only their comment makes them part of the task.
export async function selectAttachments(db: Database, where: SQL): Promise<Attachment[]> {
  const rows = await db
    .select({
      file: taskAttachment,
      size: storedFile.size,
      author: { id: user.id, name: user.name, image: user.image },
    })
    .from(taskAttachment)
    .innerJoin(storedFile, eq(storedFile.id, taskAttachment.fileId))
    .leftJoin(user, eq(user.id, taskAttachment.authorId))
    .where(and(where, ne(taskAttachment.place, "draft")))
    .orderBy(asc(taskAttachment.createdAt));
  return rows.map(({ file, size, author }) => ({
    id: file.id,
    name: file.name,
    size,
    place: file.place,
    storyId: file.storyId,
    author,
    createdAt: file.createdAt.toISOString(),
  }));
}

export interface TaskFiles {
  count: number;
  // Oldest first, those inside texts too.
  images: Task["images"];
}

export async function filesByTask(db: Database, taskIds: string[]) {
  const rows = await db
    .select({
      id: taskAttachment.id,
      taskId: taskAttachment.taskId,
      name: taskAttachment.name,
      place: taskAttachment.place,
    })
    .from(taskAttachment)
    .where(and(inArray(taskAttachment.taskId, taskIds), ne(taskAttachment.place, "draft")))
    .orderBy(asc(taskAttachment.createdAt));
  const byTask = new Map<string, TaskFiles>();
  for (const { id, taskId, name, place } of rows) {
    const files = byTask.get(taskId) ?? { count: 0, images: [] };
    byTask.set(taskId, files);
    if (place === "task") {
      files.count += 1;
    }
    if (fileType(name).kind === "image") {
      files.images.push({ id, name });
    }
  }
  return byTask;
}
