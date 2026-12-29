import type { Attachment, SessionUser, UploadQuery } from "@devidian/shared";
import type { Readable } from "node:stream";
import type { StoredFiles } from "../../uploads/stored-files.js";
import type { TaskNotices } from "../inbox/task-notices.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { TaskSocialRepository } from "../tasks/task-social.repository.js";
import type { WebhookEvents } from "../webhooks/webhook-events.js";
import type { AttachmentRow, AttachmentsRepository } from "./attachments.repository.js";

// Every function answers false or undefined when the task or file isn't there for this user.
export interface AttachmentsService {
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
  files: StoredFiles;
  access: Pick<TaskAccessRepository, "visible">;
  collaborators: Pick<TaskSocialRepository["collaborators"], "has" | "add">;
  notices: Pick<TaskNotices, "attached">;
  events: Pick<WebhookEvents, "touched">;
}

const DAY = 24 * 60 * 60 * 1000;
// Files added shortly after each other are one thing to hear about.
const TOGETHER = 5 * 60 * 1000;

export function createAttachmentsService(parts: AttachmentsParts): AttachmentsService {
  const { attachments, files, access, collaborators, notices, events } = parts;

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

  async function tell(actor: SessionUser, taskId: string, id: string, storyId: string) {
    if (!(await collaborators.has(taskId, actor.id))) {
      await collaborators.add(taskId, actor.id);
    }
    if (!(await attachments.followsAnother(id, TOGETHER))) {
      await notices.attached(actor.id, taskId, storyId);
    }
    await events.touched(actor, taskId, "attachments");
  }

  return {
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
      const fileId = await files.store(content);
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
      await files.discard({ id: found.fileId });
      return true;
    },
    cleanUp: async () => {
      // A slow upload or an unsent comment still counts for a day.
      const before = new Date(Date.now() - DAY);
      await attachments.removeDrafts(before);
      await files.discard({ before });
    },
  };
}
