import type { SessionUser } from "@devidian/shared";
import type { Readable } from "node:stream";
import type { StoredFiles } from "../../uploads/stored-files.js";
import type { ChatFileRow, ChatFilesRepository } from "./chat-files.repository.js";
import type { ChatRooms } from "./chat-rooms.js";
import type { ChatRoomsRepository } from "./chat-rooms.repository.js";

export interface ChatFilesService {
  // Undefined when the chat or file isn't there for this person.
  upload: (
    actor: SessionUser,
    roomId: string,
    name: string,
    content: Readable,
  ) => Promise<string | undefined>;
  find: (actor: SessionUser, id: string) => Promise<ChatFileRow | undefined>;
  // Only your own.
  remove: (actor: SessionUser, id: string) => Promise<boolean>;
  // Clears files that were never sent, and chats without people.
  cleanUp: () => Promise<void>;
}

interface ChatFilesParts {
  chats: ChatRooms;
  chatFiles: ChatFilesRepository;
  rooms: Pick<ChatRoomsRepository, "removeEmpty">;
  files: StoredFiles;
}

const DAY = 24 * 60 * 60 * 1000;

export function createChatFilesService(parts: ChatFilesParts): ChatFilesService {
  const { chats, chatFiles, rooms, files } = parts;

  async function find(actor: SessionUser, id: string) {
    const found = await chatFiles.find(id);
    if (!found || !(await chats.find(actor.id, found.roomId))) {
      return undefined;
    }
    if (!found.messageId && found.authorId !== actor.id) {
      return undefined;
    }
    return found;
  }

  return {
    upload: async (actor, roomId, name, content) => {
      if (!(await chats.find(actor.id, roomId))) {
        return undefined;
      }
      const fileId = await files.store(content);
      return chatFiles.add({ roomId, fileId, name, authorId: actor.id });
    },
    find,
    remove: async (actor, id) => {
      const found = await find(actor, id);
      // One that was sent goes with its message.
      if (!found || found.messageId || found.authorId !== actor.id) {
        return false;
      }
      await chatFiles.remove([id]);
      await files.discard({ id: found.fileId });
      return true;
    },
    cleanUp: async () => {
      await chatFiles.removeUnsent(new Date(Date.now() - DAY));
      await rooms.removeEmpty();
    },
  };
}
