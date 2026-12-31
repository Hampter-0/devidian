import { EVERYONE, mentionedIds } from "@devidian/shared";
import type { InboxRepository } from "../inbox/inbox.repository.js";
import type { Notify } from "../inbox/notifier.js";
import type { ChatMessagesRepository, MessagePlace } from "./chat-messages.repository.js";
import type { Room } from "./chat-rooms.js";
import type { ChatRoomsRepository } from "./chat-rooms.repository.js";

export interface ChatNotices {
  sent: (actorId: string, room: Room, message: MessagePlace) => Promise<void>;
  // Tells the people it names now and didn't before.
  edited: (actorId: string, room: Room, message: MessagePlace, before: string) => Promise<void>;
  // What came of a room or thread up to this message needs no more attention.
  read: (userId: string, message: MessagePlace) => Promise<void>;
  removed: (messageId: string) => Promise<void>;
}

interface ChatNoticesParts {
  notify: Notify;
  inbox: Pick<InboxRepository, "readChat" | "removeChat">;
  onRead: (userIds: string[]) => void;
  messages: Pick<ChatMessagesRepository, "writers">;
  rooms: Pick<ChatRoomsRepository, "muters">;
}

export function createChatNotices(parts: ChatNoticesParts): ChatNotices {
  const { notify, inbox, onRead, messages, rooms } = parts;

  // A thread in a channel concerns who wrote in it; among a few people everything concerns all.
  async function followers(room: Room, { parentId }: MessagePlace) {
    if (room.kind === "direct") {
      return room.people.map(({ id }) => id);
    }
    if (!parentId) {
      return [];
    }
    return messages.writers(parentId);
  }

  // Who muted the chat only hears about it when someone uses their own name.
  function namedIn(text: string, room: Room, muters: string[]) {
    const named = mentionedIds(text, [...room.people, EVERYONE]);
    if (!named.includes(EVERYONE.id)) {
      return named;
    }
    const listening = room.people.map(({ id }) => id).filter((id) => !muters.includes(id));
    return [...new Set([...mentionedIds(text, room.people), ...listening])];
  }

  const about = ({ roomId, id }: MessagePlace) => ({ chatRoomId: roomId, chatMessageId: id });

  return {
    sent: async (actorId, room, message) => {
      const [others, muters] = await Promise.all([followers(room, message), rooms.muters(room.id)]);
      const named = namedIn(message.text, room, muters);
      await notify(named, { ...about(message), kind: "mentioned", actorId });
      await notify(
        others.filter((id) => !named.includes(id) && !muters.includes(id)),
        { ...about(message), threadId: message.parentId, kind: "chat", actorId },
      );
    },
    edited: async (actorId, room, message, before) => {
      const muters = await rooms.muters(room.id);
      const known = namedIn(before, room, muters);
      const named = namedIn(message.text, room, muters).filter((id) => !known.includes(id));
      await notify(named, { ...about(message), kind: "mentioned", actorId });
    },
    read: async (userId, message) => {
      if (await inbox.readChat(userId, message)) {
        onRead([userId]);
      }
    },
    removed: async (messageId) => {
      onRead(await inbox.removeChat(messageId));
    },
  };
}
