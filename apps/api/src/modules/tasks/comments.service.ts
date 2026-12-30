import type { EditCommentInput, NewCommentInput, SessionUser, Story } from "@devidian/shared";
import { canDeleteFrom } from "@devidian/shared";
import type { AttachmentsRepository } from "../attachments/attachments.repository.js";
import type { TaskNotices } from "../inbox/task-notices.js";
import type { MembersRepository } from "../members/members.repository.js";
import type { WebhookEvents } from "../webhooks/webhook-events.js";
import type { StoriesRepository } from "./stories.repository.js";
import type { TaskAccessRepository } from "./task-access.repository.js";
import type { TaskSocialRepository } from "./task-social.repository.js";

// What people say about a task. Every function answers false or undefined when the task or the
// comment isn't there for this user.
export interface CommentsService {
  list: (actor: SessionUser, taskId: string) => Promise<Story[] | undefined>;
  add: (actor: SessionUser, taskId: string, input: NewCommentInput) => Promise<boolean>;
  edit: (actor: SessionUser, storyId: string, input: EditCommentInput) => Promise<boolean>;
  remove: (actor: SessionUser, storyId: string) => Promise<boolean>;
  pin: (actor: SessionUser, storyId: string, pinned: boolean) => Promise<boolean>;
  react: (actor: SessionUser, storyId: string, emoji: string, on: boolean) => Promise<boolean>;
}

export interface CommentsParts {
  access: Pick<TaskAccessRepository, "visible">;
  social: Pick<TaskSocialRepository, "collaborators">;
  stories: StoriesRepository;
  members: Pick<MembersRepository, "find">;
  notices: Pick<TaskNotices, "commented" | "mentioned">;
  events: Pick<WebhookEvents, "commented">;
  attachments: Pick<AttachmentsRepository, "claim" | "list">;
}

export function createCommentsService(parts: CommentsParts): CommentsService {
  const { access, social, stories, members, notices, events, attachments } = parts;

  async function sees(actor: SessionUser, taskId: string) {
    return (await access.visible(actor.id, [taskId])).has(taskId);
  }

  async function seesComment(actor: SessionUser, storyId: string) {
    const place = await stories.place(storyId);
    return place !== undefined && (await sees(actor, place.taskId));
  }

  // Replies go one level deep, so a reply to a reply joins the same thread.
  async function threadOf(taskId: string, parentId: string) {
    const place = await stories.place(parentId);
    if (place?.taskId !== taskId || place.kind !== "comment") {
      return undefined;
    }
    return place.parentId ?? parentId;
  }

  async function hasFiles(taskId: string, storyId: string, added: string[]) {
    const files = await attachments.list(taskId);
    return added.length > 0 || files.some((file) => file.storyId === storyId);
  }

  return {
    list: async (actor, taskId) => {
      if (!(await sees(actor, taskId))) {
        return undefined;
      }
      return stories.list(taskId);
    },
    add: async (actor, taskId, { text, parentId, mentionIds = [], attachmentIds = [] }) => {
      if (!(await sees(actor, taskId))) {
        return false;
      }
      const thread = parentId && (await threadOf(taskId, parentId));
      if (parentId && !thread) {
        return false;
      }
      const storyId = await stories.add(taskId, actor.id, "comment", text, thread);
      const comment = { storyId, taskId, authorId: actor.id };
      const files = await attachments.claim(attachmentIds, comment);
      if (text === "" && files === 0) {
        await stories.remove(storyId, actor.id);
        return false;
      }
      const mentioned: string[] = [];
      for (const id of new Set([actor.id, ...mentionIds])) {
        if (await members.find(id)) {
          await social.collaborators.add(taskId, id);
          mentioned.push(id);
        }
      }
      await notices.commented(actor.id, { taskId, storyId, mentioned });
      await events.commented(actor, taskId, { id: storyId, text });
      return true;
    },
    edit: async (actor, storyId, { text, attachmentIds = [] }) => {
      const place = await stories.place(storyId);
      if (!place || (text === "" && !(await hasFiles(place.taskId, storyId, attachmentIds)))) {
        return false;
      }
      if (!(await stories.edit(storyId, actor.id, text))) {
        return false;
      }
      const comment = { storyId, taskId: place.taskId, authorId: actor.id };
      await attachments.claim(attachmentIds, comment);
      await notices.mentioned(actor.id, place.taskId, { before: place.text, after: text, storyId });
      return true;
    },
    remove: async (actor, storyId) => {
      const anyones = canDeleteFrom(actor, undefined) && (await seesComment(actor, storyId));
      if (anyones) {
        return stories.remove(storyId);
      }
      return stories.remove(storyId, actor.id);
    },
    pin: async (actor, storyId, pinned) => {
      if (!(await seesComment(actor, storyId))) {
        return false;
      }
      await stories.pin(storyId, pinned);
      return true;
    },
    react: async (actor, storyId, emoji, on) => {
      if (!(await seesComment(actor, storyId))) {
        return false;
      }
      await stories.react(storyId, actor.id, emoji, on);
      return true;
    },
  };
}
