import type { DependencyInput, SessionUser, TaskLink } from "@devidian/shared";
import type { TaskNotices } from "../inbox/task-notices.js";
import type { MembersRepository } from "../members/members.repository.js";
import type { WebhookEvents } from "../webhooks/webhook-events.js";
import type { StoriesRepository } from "./stories.repository.js";
import type { TaskAccessRepository } from "./task-access.repository.js";
import type { TaskSocialRepository } from "./task-social.repository.js";
import type { TasksRepository } from "./tasks.repository.js";

// What people do around a task: follow it, like it and link it to others.
// Every function answers false when the task isn't there for this user.
export interface TaskSocialService {
  setCollaborator: (
    actor: SessionUser,
    taskId: string,
    userId: string,
    on: boolean,
  ) => Promise<boolean>;
  setLike: (actor: SessionUser, taskId: string, on: boolean) => Promise<boolean>;
  setDependency: (
    actor: SessionUser,
    taskId: string,
    input: DependencyInput,
    on: boolean,
  ) => Promise<boolean>;
  search: (actor: SessionUser, query: string, exceptId?: string) => Promise<TaskLink[]>;
  // Marks a task as a duplicate: what people added to it goes to the other one, and it is done.
  merge: (actor: SessionUser, taskId: string, intoId: string) => Promise<boolean>;
}

export interface TaskSocialParts {
  access: TaskAccessRepository;
  social: TaskSocialRepository;
  stories: StoriesRepository;
  members: Pick<MembersRepository, "find">;
  tasks: Pick<TasksRepository, "complete" | "titleOf">;
  notices: Pick<TaskNotices, "added" | "completed">;
  events: Pick<WebhookEvents, "completed">;
}

const FOUND = 20;

export function createTaskSocialService(parts: TaskSocialParts): TaskSocialService {
  const { access, social, stories, members, tasks, notices, events } = parts;

  async function sees(actor: SessionUser, ...taskIds: string[]) {
    const visible = await access.visible(actor.id, taskIds);
    return taskIds.every((id) => visible.has(id));
  }

  return {
    setCollaborator: async (actor, taskId, userId, on) => {
      if (!(await sees(actor, taskId)) || !(await members.find(userId))) {
        return false;
      }
      if (on) {
        const known = await social.collaborators.has(taskId, userId);
        await social.collaborators.add(taskId, userId);
        if (!known) {
          await notices.added(actor.id, taskId, userId);
        }
        return true;
      }
      await social.collaborators.remove(taskId, userId);
      return true;
    },
    setLike: async (actor, taskId, on) => {
      if (!(await sees(actor, taskId))) {
        return false;
      }
      if (on) {
        await social.likes.add(taskId, actor.id);
        return true;
      }
      await social.likes.remove(taskId, actor.id);
      return true;
    },
    setDependency: async (actor, taskId, { otherId, kind }, on) => {
      if (taskId === otherId || !(await sees(actor, taskId, otherId))) {
        return false;
      }
      let [blockingId, blockedId] = [otherId, taskId];
      if (kind === "blocking") {
        [blockingId, blockedId] = [taskId, otherId];
      }
      await social.undepend(blockingId, blockedId);
      if (on) {
        // Two tasks can't wait for each other, so the latest choice wins.
        await social.undepend(blockedId, blockingId);
        await social.depend(blockingId, blockedId);
      }
      return true;
    },
    search: async (actor, query, exceptId) => {
      const found = await social.search(query, exceptId);
      const visible = await access.visible(
        actor.id,
        found.map((link) => link.id),
      );
      return found.filter((link) => visible.has(link.id)).slice(0, FOUND);
    },
    merge: async (actor, taskId, intoId) => {
      if (taskId === intoId || !(await sees(actor, taskId, intoId))) {
        return false;
      }
      await social.absorb(taskId, intoId);
      await tasks.complete(taskId);
      await stories.add(taskId, actor.id, "merged", (await tasks.titleOf(intoId)) ?? "");
      await notices.completed(actor.id, taskId);
      await events.completed(actor, taskId);
      return true;
    },
  };
}
