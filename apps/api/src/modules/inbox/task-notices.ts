import { mentionedIds, type Field, type Task } from "@devidian/shared";
import type { MembersRepository } from "../members/members.repository.js";
import type { TaskSocialRepository } from "../tasks/task-social.repository.js";
import type { Notify } from "./notifier.js";
import type { RecipientsRepository } from "./recipients.repository.js";

interface CommentNotice {
  taskId: string;
  storyId: string;
  mentioned: string[];
}

// Who hears about what happens to a task. Everyone gets one notification per change, the most
// personal one.
export interface TaskNotices {
  changed: (actorId: string, before: Task, after: Task) => Promise<void>;
  copied: (actorId: string, task: Task) => Promise<void>;
  completed: (actorId: string, taskId: string, except?: string[]) => Promise<void>;
  commented: (actorId: string, comment: CommentNotice) => Promise<void>;
  attached: (actorId: string, taskId: string, storyId: string) => Promise<void>;
  // Puts the people a text newly names on the task and gives their ids.
  mentioned: (actorId: string, taskId: string, texts: MentionTexts) => Promise<string[]>;
  added: (actorId: string, taskId: string, userId: string) => Promise<void>;
  fieldChanged: (actorId: string, taskId: string, field: Field) => Promise<void>;
}

interface MentionTexts {
  before: string;
  after: string;
  // The comment, when it isn't the description.
  storyId?: string;
}

export interface TaskNoticesParts {
  notify: Notify;
  recipients: RecipientsRepository;
  members: Pick<MembersRepository, "list">;
  collaborators: Pick<TaskSocialRepository["collaborators"], "add">;
}

const idsOf = (task: Task) => task.assignees.map(({ id }) => id);

export function createTaskNotices(parts: TaskNoticesParts): TaskNotices {
  const { notify, recipients, members, collaborators } = parts;

  async function followersExcept(taskId: string, except: string[]) {
    return (await recipients.followers(taskId)).filter((id) => !except.includes(id));
  }

  const notices: TaskNotices = {
    changed: async (actorId, before, after) => {
      const taskId = after.id;
      const assigned = idsOf(after).filter((id) => !idsOf(before).includes(id));
      await notify(assigned, { kind: "assigned", taskId, actorId });
      const texts = { before: before.description, after: after.description };
      const told = [...assigned, ...(await notices.mentioned(actorId, taskId, texts))];
      if (!before.completed && after.completed) {
        await notices.completed(actorId, taskId, told);
        return;
      }
      if (before.dueDate !== after.dueDate) {
        const followers = await followersExcept(taskId, told);
        await notify(followers, { kind: "due", taskId, actorId, text: after.dueDate ?? "" });
      }
    },
    copied: (actorId, task) => notify(idsOf(task), { kind: "assigned", taskId: task.id, actorId }),
    completed: async (actorId, taskId, except = []) => {
      await notify(await followersExcept(taskId, except), { kind: "completed", taskId, actorId });
      for (const { taskId: freed, userId } of await recipients.unblockedBy(taskId)) {
        await notify([userId], { kind: "unblocked", taskId: freed, actorId });
      }
    },
    commented: async (actorId, { taskId, storyId, mentioned }) => {
      await notify(mentioned, { kind: "mentioned", taskId, actorId, storyId });
      const followers = await followersExcept(taskId, mentioned);
      await notify(followers, { kind: "commented", taskId, actorId, storyId });
    },
    attached: async (actorId, taskId, storyId) => {
      const followers = await recipients.followers(taskId);
      await notify(followers, { kind: "attached", taskId, actorId, storyId });
    },
    mentioned: async (actorId, taskId, { before, after, storyId }) => {
      if (before === after || !after.includes("@")) {
        return [];
      }
      const people = await members.list();
      const known = mentionedIds(before, people);
      const named = mentionedIds(after, people).filter((id) => !known.includes(id));
      for (const id of named) {
        await collaborators.add(taskId, id);
      }
      await notify(named, { kind: "mentioned", taskId, actorId, storyId });
      return named;
    },
    added: (actorId, taskId, userId) => notify([userId], { kind: "added", taskId, actorId }),
    fieldChanged: async (actorId, taskId, field) => {
      if (field.notify) {
        const followers = await recipients.followers(taskId);
        await notify(followers, { kind: "field", taskId, actorId, text: field.name });
      }
    },
  };
  return notices;
}
