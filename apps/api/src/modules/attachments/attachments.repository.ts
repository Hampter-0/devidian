import {
  and,
  eq,
  gt,
  inArray,
  lt,
  notInArray,
  sql,
  storedFile,
  taskAttachment,
  taskStory,
  type Database,
  type SQL,
} from "@devidian/db";
import type { Attachment, AttachmentPlace } from "@devidian/shared";
import { selectAttachments } from "./attachment-rows.js";

export interface AttachmentRow {
  id: string;
  taskId: string;
  fileId: string;
  storyId: string | null;
  authorId: string | null;
  name: string;
  size: number;
  place: AttachmentPlace;
  // The text of the comment it is in; null when it isn't in one.
  comment: string | null;
}

export interface NewAttachment {
  taskId: string;
  fileId: string;
  authorId: string;
  name: string;
  place: AttachmentPlace;
}

export interface AttachmentsRepository {
  list: (taskId: string) => Promise<Attachment[]>;
  find: (id: string) => Promise<AttachmentRow | undefined>;
  // Files on a task get a line in its activity, whose id comes along.
  add: (attachment: NewAttachment) => Promise<{ id: string; storyId: string | null }>;
  // Moves someone's drafts into their comment and gives how many there were.
  claim: (ids: string[], comment: ClaimingComment) => Promise<number>;
  // Whether this person already added a file to the task just before this one.
  followsAnother: (id: string, within: number) => Promise<boolean>;
  // What the comment or activity line has besides text goes with its last file.
  remove: (attachment: AttachmentRow) => Promise<void>;
  removeDrafts: (before: Date) => Promise<void>;
  startFile: () => Promise<string>;
  finishFile: (fileId: string, size: number) => Promise<void>;
  // Forgets files nothing uses and gives their ids, to take them off the disk.
  forgetUnused: (which: { id: string } | { before: Date }) => Promise<string[]>;
}

interface ClaimingComment {
  storyId: string;
  taskId: string;
  authorId: string;
}

function chosen(which: { id: string } | { before: Date }): SQL {
  if ("id" in which) {
    return eq(storedFile.id, which.id);
  }
  return lt(storedFile.createdAt, which.before);
}

export function createAttachmentsRepository(db: Database): AttachmentsRepository {
  return {
    list: (taskId) => selectAttachments(db, eq(taskAttachment.taskId, taskId)),
    find: async (id) => {
      const [row] = await db
        .select({
          id: taskAttachment.id,
          taskId: taskAttachment.taskId,
          fileId: taskAttachment.fileId,
          storyId: taskAttachment.storyId,
          authorId: taskAttachment.authorId,
          name: taskAttachment.name,
          size: storedFile.size,
          place: taskAttachment.place,
          comment: sql<
            string | null
          >`case when ${taskStory.kind} = 'comment' then ${taskStory.text} end`,
        })
        .from(taskAttachment)
        .innerJoin(storedFile, eq(storedFile.id, taskAttachment.fileId))
        .leftJoin(taskStory, eq(taskStory.id, taskAttachment.storyId))
        .where(eq(taskAttachment.id, id));
      return row;
    },
    add: (attachment) =>
      db.transaction(async (tx) => {
        const { taskId, authorId, name, place } = attachment;
        let storyId: string | null = null;
        if (place === "task") {
          const [story] = await tx
            .insert(taskStory)
            .values({ taskId, authorId, kind: "attached", text: name })
            .returning({ id: taskStory.id });
          storyId = story?.id ?? null;
        }
        const [row] = await tx
          .insert(taskAttachment)
          .values({ ...attachment, storyId })
          .returning({ id: taskAttachment.id });
        return { id: row?.id ?? "", storyId };
      }),
    claim: async (ids, { storyId, taskId, authorId }) => {
      if (ids.length === 0) {
        return 0;
      }
      const rows = await db
        .update(taskAttachment)
        .set({ place: "task", storyId })
        .where(
          and(
            inArray(taskAttachment.id, ids),
            eq(taskAttachment.taskId, taskId),
            eq(taskAttachment.authorId, authorId),
            eq(taskAttachment.place, "draft"),
          ),
        )
        .returning({ id: taskAttachment.id });
      return rows.length;
    },
    followsAnother: async (id, within) => {
      const [own] = await db.select().from(taskAttachment).where(eq(taskAttachment.id, id));
      if (!own?.authorId) {
        return false;
      }
      const earlier = await db
        .select({ id: taskAttachment.id })
        .from(taskAttachment)
        .innerJoin(taskStory, eq(taskStory.id, taskAttachment.storyId))
        .where(
          and(
            eq(taskAttachment.taskId, own.taskId),
            eq(taskAttachment.authorId, own.authorId),
            eq(taskStory.kind, "attached"),
            lt(taskAttachment.createdAt, own.createdAt),
            gt(taskAttachment.createdAt, new Date(own.createdAt.getTime() - within)),
          ),
        )
        .limit(1);
      return earlier.length > 0;
    },
    remove: async ({ id, storyId, comment }) => {
      await db.transaction(async (tx) => {
        await tx.delete(taskAttachment).where(eq(taskAttachment.id, id));
        if (!storyId || comment) {
          return;
        }
        const used = tx.select({ id: taskAttachment.storyId }).from(taskAttachment);
        await tx
          .delete(taskStory)
          .where(
            and(
              eq(taskStory.id, storyId),
              notInArray(taskStory.id, used.where(eq(taskAttachment.storyId, storyId))),
            ),
          );
      });
    },
    removeDrafts: async (before) => {
      await db
        .delete(taskAttachment)
        .where(and(eq(taskAttachment.place, "draft"), lt(taskAttachment.createdAt, before)));
    },
    startFile: async () => {
      const [row] = await db.insert(storedFile).values({}).returning({ id: storedFile.id });
      if (!row) {
        throw new Error("Could not start the file");
      }
      return row.id;
    },
    finishFile: async (fileId, size) => {
      await db.update(storedFile).set({ size }).where(eq(storedFile.id, fileId));
    },
    forgetUnused: async (which) => {
      const used = db.select({ id: taskAttachment.fileId }).from(taskAttachment);
      const rows = await db
        .delete(storedFile)
        .where(and(chosen(which), notInArray(storedFile.id, used)))
        .returning({ id: storedFile.id });
      return rows.map((row) => row.id);
    },
  };
}
