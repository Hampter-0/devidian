import { inArray, task, type Database } from "@devidian/db";
import type { MessageTaskInput, SessionUser, TaskLink } from "@devidian/shared";
import type { AttachmentsRepository } from "../attachments/attachments.repository.js";
import type { LiveHub } from "../live/live-hub.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import { selectLinks, toLink } from "../tasks/task-extras.js";
import type { TasksService } from "../tasks/tasks.service.js";
import type { ChatFilesRepository } from "./chat-files.repository.js";
import type { ChatMessagesRepository, MessagePlace } from "./chat-messages.repository.js";

// Tasks that are made from messages.
export interface ChatTasks {
  // Those this person can see, by id.
  links: (actor: SessionUser, ids: string[]) => Promise<Map<string, TaskLink>>;
  // Undefined when they can't add tasks there. A message that has a task gives that one.
  make: (
    actor: SessionUser,
    message: MessagePlace,
    input: MessageTaskInput,
  ) => Promise<TaskLink | undefined>;
}

interface ChatTasksParts {
  db: Database;
  tasks: Pick<TasksService, "create" | "update" | "remove">;
  access: Pick<TaskAccessRepository, "visible">;
  attachments: Pick<AttachmentsRepository, "add">;
  chatFiles: Pick<ChatFilesRepository, "inMessage">;
  messages: Pick<ChatMessagesRepository, "linkTask" | "find">;
  hub: Pick<LiveHub, "changed">;
  appUrl: string;
}

export function createChatTasks(parts: ChatTasksParts): ChatTasks {
  const { db, tasks, access, attachments, chatFiles, messages, hub, appUrl } = parts;

  async function links(actor: SessionUser, ids: string[]) {
    if (ids.length === 0) {
      return new Map<string, TaskLink>();
    }
    const visible = await access.visible(actor.id, ids);
    if (visible.size === 0) {
      return new Map<string, TaskLink>();
    }
    const rows = await selectLinks(db).where(inArray(task.id, [...visible]));
    return new Map(rows.map((row) => [row.id, toLink(row)]));
  }

  function descriptionOf({ id, roomId, parentId, text }: MessagePlace) {
    const url = new URL(`/chat/${roomId}`, appUrl);
    url.searchParams.set("message", id);
    if (parentId) {
      url.searchParams.set("thread", parentId);
    }
    return `${text}\n\n[From a chat message](${url.href})`.trim();
  }

  return {
    links,
    make: async (actor, message, { projectKey, title }) => {
      if (message.taskId) {
        return (await links(actor, [message.taskId])).get(message.taskId);
      }
      const made = await tasks.create(actor, projectKey, { title });
      if (typeof made === "string") {
        return undefined;
      }
      if (!(await messages.linkTask(message.id, made.id))) {
        // Someone else made one from it at the same moment.
        await tasks.remove(actor, projectKey, made.number);
        const taskId = (await messages.find(message.id))?.taskId ?? "";
        return (await links(actor, [taskId])).get(taskId);
      }
      await tasks.update(actor, projectKey, made.number, { description: descriptionOf(message) });
      for (const { fileId, name } of await chatFiles.inMessage(message.id)) {
        await attachments.add({
          taskId: made.id,
          fileId,
          name,
          authorId: actor.id,
          place: "task",
        });
      }
      hub.changed(["tasks", `project:${projectKey.toUpperCase()}`], { taskIds: [made.id] });
      return (await links(actor, [made.id])).get(made.id);
    },
  };
}
