import type {
  ChatMessage,
  ChatPage,
  ChatPageQuery,
  ChatRoom,
  MessageTaskInput,
  SessionUser,
  TaskLink,
} from "@devidian/shared";
import { canDeleteFrom } from "@devidian/shared";
import type { z } from "zod";
import type { editMessageSchema, readChatSchema, sendMessageSchema } from "@devidian/shared";
import type { StoredFiles } from "../../uploads/stored-files.js";
import type { LiveHub } from "../live/live-hub.js";
import type { PollsRepository } from "../polls/polls.repository.js";
import type { StoredMessage } from "./chat-message-rows.js";
import type { ChatMessagesRepository, MessagePlace } from "./chat-messages.repository.js";
import type { ChatNotices } from "./chat-notices.js";
import type { ChatRooms, Room } from "./chat-rooms.js";
import type { ChatRoomsRepository } from "./chat-rooms.repository.js";
import type { ChatTasks } from "./chat-tasks.js";

// Every function answers false or undefined when the chat or message isn't there for this person.
export interface ChatService {
  rooms: (actor: SessionUser) => Promise<ChatRoom[]>;
  // Undefined when none of them can chat.
  start: (actor: SessionUser, userIds: string[]) => Promise<string | undefined>;
  mute: (actor: SessionUser, roomId: string, muted: boolean) => Promise<boolean>;
  read: (
    actor: SessionUser,
    roomId: string,
    input: z.output<typeof readChatSchema>,
  ) => Promise<boolean>;
  page: (actor: SessionUser, roomId: string, query: ChatPageQuery) => Promise<ChatPage | undefined>;
  thread: (actor: SessionUser, roomId: string, id: string) => Promise<ChatMessage[] | undefined>;
  search: (actor: SessionUser, text: string) => Promise<ChatMessage[]>;
  send: (
    actor: SessionUser,
    roomId: string,
    input: z.output<typeof sendMessageSchema>,
  ) => Promise<string | undefined>;
  edit: (
    actor: SessionUser,
    id: string,
    input: z.output<typeof editMessageSchema>,
  ) => Promise<boolean>;
  remove: (actor: SessionUser, id: string) => Promise<boolean>;
  react: (actor: SessionUser, id: string, emoji: string, on: boolean) => Promise<boolean>;
  makeTask: (
    actor: SessionUser,
    id: string,
    input: MessageTaskInput,
  ) => Promise<TaskLink | undefined>;
}

interface ChatParts {
  chats: ChatRooms;
  rooms: ChatRoomsRepository;
  messages: ChatMessagesRepository;
  polls: Pick<PollsRepository, "ofMessages">;
  tasks: ChatTasks;
  notices: ChatNotices;
  files: Pick<StoredFiles, "discard">;
  hub: Pick<LiveHub, "talked">;
}

const FOUND_MAX = 50;

export function createChatService(parts: ChatParts): ChatService {
  const { chats, rooms, messages, polls, tasks, notices, files, hub } = parts;

  function tell(room: Room) {
    hub.talked(
      room.people.map(({ id }) => id),
      room.id,
    );
  }

  async function shown(actor: SessionUser, list: StoredMessage[]): Promise<ChatMessage[]> {
    const links = await tasks.links(
      actor,
      list.flatMap(({ taskId }) => taskId ?? []),
    );
    const asked = await polls.ofMessages(
      list.map(({ id }) => id),
      actor.id,
    );
    return list.map(({ taskId, ...message }) => {
      const poll = asked.get(message.id);
      return {
        ...message,
        task: links.get(taskId ?? "") ?? null,
        poll: (poll && { ...poll, mayEdit: message.author?.id === actor.id }) ?? null,
      };
    });
  }

  async function locate(actor: SessionUser, id: string) {
    const message = await messages.find(id);
    const room = message && (await chats.find(actor.id, message.roomId));
    if (!room) {
      return undefined;
    }
    return { message, room };
  }

  async function locateOwn(actor: SessionUser, id: string) {
    const found = await locate(actor, id);
    if (found?.message.authorId !== actor.id) {
      return undefined;
    }
    return found;
  }

  // A reply to a reply joins the same thread.
  async function threadOf(roomId: string, parentId: string): Promise<string | undefined> {
    const parent: MessagePlace | undefined = await messages.find(parentId);
    if (parent) {
      if (parent.roomId !== roomId) {
        return undefined;
      }
      return parent.parentId ?? parent.id;
    }
    // Deleted, but others are still talking under it.
    const [root, ...replies] = await messages.thread(roomId, parentId);
    if (replies.length === 0) {
      return undefined;
    }
    return root?.id;
  }

  return {
    rooms: async (actor) => {
      const list = await chats.of(actor.id);
      const seats = await rooms.seats(
        actor.id,
        list.map(({ id }) => id),
      );
      return list.flatMap((room) => {
        const seat = seats.get(room.id);
        if (!seat) {
          return [];
        }
        const { readAt, muted, unread, lastMessageAt } = seat;
        return [
          {
            ...room,
            muted,
            unread,
            readAt: readAt.toISOString(),
            lastMessageAt: lastMessageAt?.toISOString() ?? null,
          },
        ];
      });
    },
    start: async (actor, userIds) => {
      const people = await rooms.people();
      const wanted = new Set([actor.id, ...userIds]);
      const known = [...wanted].filter((id) => people.has(id));
      if (known.length < 2 || known.length < wanted.size) {
        return undefined;
      }
      return rooms.startDirect(known, actor.id);
    },
    mute: async (actor, roomId, muted) => {
      if (!(await chats.find(actor.id, roomId))) {
        return false;
      }
      await rooms.mute(roomId, actor.id, muted);
      hub.talked([actor.id], roomId);
      return true;
    },
    read: async (actor, roomId, { messageId, unread }) => {
      const found = await locate(actor, messageId);
      if (found?.room.id !== roomId) {
        return false;
      }
      const { message } = found;
      if (!message.parentId) {
        await rooms.read(roomId, actor.id, messageId, unread);
      }
      if (!unread) {
        await notices.read(actor.id, message);
      }
      return true;
    },
    page: async (actor, roomId, query) => {
      if (!(await chats.find(actor.id, roomId))) {
        return undefined;
      }
      const page = await messages.page(roomId, query);
      return { ...page, messages: await shown(actor, page.messages) };
    },
    thread: async (actor, roomId, id) => {
      if (!(await chats.find(actor.id, roomId))) {
        return undefined;
      }
      const list = await messages.thread(roomId, id);
      if (list[0]?.id !== id) {
        return undefined;
      }
      return shown(actor, list);
    },
    search: async (actor, text) => {
      const list = await chats.of(actor.id);
      const found = await messages.search(
        list.map(({ id }) => id),
        text,
        FOUND_MAX,
      );
      return shown(actor, found);
    },
    send: async (actor, roomId, { text, fileIds, parentId, poll }) => {
      const room = await chats.find(actor.id, roomId);
      const thread = parentId && (await threadOf(roomId, parentId));
      if (!room || (parentId && !thread)) {
        return undefined;
      }
      const id = await messages.add(
        { roomId, authorId: actor.id, text, parentId: thread },
        fileIds,
        poll,
      );
      const message = id && (await messages.find(id));
      if (!message) {
        return undefined;
      }
      if (!thread) {
        await rooms.read(roomId, actor.id, id, false);
      }
      tell(room);
      await notices.sent(actor.id, room, message);
      return id;
    },
    edit: async (actor, id, { text, fileIds }) => {
      const found = await locateOwn(actor, id);
      if (!found || !(await messages.edit(found.message, text, fileIds))) {
        return false;
      }
      tell(found.room);
      await notices.edited(actor.id, found.room, { ...found.message, text }, found.message.text);
      return true;
    },
    remove: async (actor, id) => {
      const found = await locate(actor, id);
      if (!found || !canDeleteFrom(actor, found.message.authorId)) {
        return false;
      }
      for (const fileId of await messages.remove(id)) {
        await files.discard({ id: fileId });
      }
      tell(found.room);
      await notices.removed(id);
      return true;
    },
    react: async (actor, id, emoji, on) => {
      const found = await locate(actor, id);
      if (!found) {
        return false;
      }
      await messages.react(id, actor.id, emoji, on);
      tell(found.room);
      return true;
    },
    makeTask: async (actor, id, input) => {
      const found = await locate(actor, id);
      if (!found) {
        return undefined;
      }
      const made = await tasks.make(actor, found.message, input);
      if (made) {
        tell(found.room);
      }
      return made;
    },
  };
}
