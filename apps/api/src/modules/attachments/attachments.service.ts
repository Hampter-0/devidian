import type { Attachment, SessionUser, UploadQuery } from "@devidian/shared";
import type { Readable } from "node:stream";
import type { FileStorage } from "../../uploads/file-storage.js";
import type { TaskNotices } from "../inbox/task-notices.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { TaskSocialRepository } from "../tasks/task-social.repository.js";
import type { AttachmentRow, AttachmentsRepository } from "./attachments.repository.js";

// Every function answers false or undefined when the task or file isn't there for this user.
export interface AttachmentsService {
  maxBytes: number;
  list: (actor: SessionUser, taskId: string) => Promise<Attachment[] | undefined>;
  // Throws a FileTooLargeError for one over the limit.
  upload: (
    actor: SessionUser,
    taskId: string,
    file: UploadQuery,
    content: Readable,
  ) => Promise<string | undefined>;
  find: (actor: SessionUser, id: string) => Promise<AttachmentRow | undefined>;
  remove: (actor: SessionUser, id: string) => Promise<boolean>;
  // Clears files nothing uses any more, such as those of deleted tasks.
  cleanUp: () => Promise<void>;
}

export interface AttachmentsParts {
  attachments: AttachmentsRepository;
  storage: FileStorage;
  access: Pick<TaskAccessRepository, "visible">;
  collaborators: Pick<TaskSocialRepository["collaborators"], "has" | "add">;
  notices: Pick<TaskNotices, "attached">;
  maxBytes: number;
}

const DAY = 24 * 60 * 60 * 1000;
// Files added shortly after each other are one thing to hear about.
const TOGETHER = 5 * 60 * 1000;

export function createAttachmentsService(parts: AttachmentsParts): AttachmentsService {
  const { attachments, storage, access, collaborators, notices, maxBytes } = parts;

  async function sees(actor: SessionUser, taskId: string) {
    return (await access.visible(actor.id, [taskId])).has(taskId);
  }

  async function find(actor: SessionUser, id: string) {
    const found = await attachments.find(id);
    if (!found || !(await sees(actor, found.taskId))) {
      return undefined;
    }
    if (found.place === "draft" && found.authorId !== actor.id) {
      return undefined;
    }
    return found;
  }

  async function discard(which: Parameters<AttachmentsRepository["forgetUnused"]>[0]) {
    for (const id of await attachments.forgetUnused(which)) {
      await storage.remove(id);
    }
  }

  async function store(content: Readable) {
    const id = await attachments.startFile();
    try {
      await attachments.finishFile(id, await storage.save(id, content, maxBytes));
    } catch (error) {
      await discard({ id });
      throw error;
    }
    return id;
  }

  async function tell(actor: SessionUser, taskId: string, id: string, storyId: string) {
    if (!(await collaborators.has(taskId, actor.id))) {
      await collaborators.add(taskId, actor.id);
    }
    if (!(await attachments.followsAnother(id, TOGETHER))) {
      await notices.attached(actor.id, taskId, storyId);
    }
  }

  return {
    maxBytes,
    list: async (actor, taskId) => {
      if (!(await sees(actor, taskId))) {
        return undefined;
      }
      return attachments.list(taskId);
    },
    upload: async (actor, taskId, file, content) => {
      if (!(await sees(actor, taskId))) {
        return undefined;
      }
      const fileId = await store(content);
      const { id, storyId } = await attachments.add({
        ...file,
        taskId,
        fileId,
        authorId: actor.id,
      });
      if (storyId) {
        await tell(actor, taskId, id, storyId);
      }
      return id;
    },
    find,
    remove: async (actor, id) => {
      const found = await find(actor, id);
      // What someone else said stays as they said it.
      const isTheirs = found?.comment !== null && found?.authorId !== actor.id;
      if (!found || isTheirs || found.place === "inline") {
        return false;
      }
      await attachments.remove(found);
      await discard({ id: found.fileId });
      return true;
    },
    cleanUp: async () => {
      // A slow upload or an unsent comment still counts for a day.
      const before = new Date(Date.now() - DAY);
      await attachments.removeDrafts(before);
      await discard({ before });
    },
  };
}
