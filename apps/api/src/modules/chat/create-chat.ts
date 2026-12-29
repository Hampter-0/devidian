import type { Database } from "@devidian/db";
import type { StoredFiles } from "../../uploads/stored-files.js";
import type { AttachmentsRepository } from "../attachments/attachments.repository.js";
import type { InboxRepository } from "../inbox/inbox.repository.js";
import type { Notify } from "../inbox/notifier.js";
import type { LiveHub } from "../live/live-hub.js";
import type { PollsRepository } from "../polls/polls.repository.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { TasksService } from "../tasks/tasks.service.js";
import { createChatFilesRepository } from "./chat-files.repository.js";
import { createChatFilesService } from "./chat-files.service.js";
import { createChatMessagesRepository } from "./chat-messages.repository.js";
import { createChatNotices } from "./chat-notices.js";
import type { ChatRooms } from "./chat-rooms.js";
import type { ChatRoomsRepository } from "./chat-rooms.repository.js";
import { createChatTasks } from "./chat-tasks.js";
import { createChatService } from "./chat.service.js";

interface ChatParts {
  chats: ChatRooms;
  rooms: ChatRoomsRepository;
  polls: PollsRepository;
  tasks: TasksService;
  access: TaskAccessRepository;
  attachments: AttachmentsRepository;
  files: StoredFiles;
  hub: LiveHub;
  notify: Notify;
  inbox: InboxRepository;
  appUrl: string;
}

export function createChat(db: Database, parts: ChatParts) {
  const { chats, rooms, polls, files, hub, notify, inbox } = parts;
  const messages = createChatMessagesRepository(db);
  const chatFiles = createChatFilesRepository(db);
  const tasks = createChatTasks({ ...parts, db, messages, chatFiles });
  const notices = createChatNotices({ notify, inbox, onRead: hub.notified, messages, rooms });
  return {
    chat: createChatService({ chats, rooms, messages, polls, tasks, notices, files, hub }),
    chatFiles: createChatFilesService({ chats, chatFiles, rooms, files }),
  };
}

export type ChatServices = ReturnType<typeof createChat>;
