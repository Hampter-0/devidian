import {
  type ChatMessage,
  type ChatPage,
  type ChatRoom,
  type EditMessageInput,
  type MessageTaskInput,
  type Person,
  type ReadChatInput,
  type SendMessageInput,
} from "@devidian/shared";
import { fakePoll, type FakePollsState } from "./fake-polls.js";
import { fakeTask, nextNumber, type FakeTasksState } from "./fake-tasks.js";

export interface FakeChatState {
  chatRooms: ChatRoom[];
  // Those in threads too, oldest first.
  chatMessages: ChatMessage[];
}

type State = FakeChatState & FakeTasksState & FakePollsState;

const done = () => new Response(null, { status: 204 });

export function fakeRoom(name: string, changes: Partial<ChatRoom> = {}): ChatRoom {
  return {
    id: crypto.randomUUID(),
    kind: "direct",
    name,
    project: null,
    people: [],
    muted: false,
    readAt: new Date().toISOString(),
    unread: 0,
    lastMessageAt: null,
    ...changes,
  };
}

export function fakeMessage(
  room: ChatRoom,
  author: Person,
  text: string,
  changes: Partial<ChatMessage> = {},
): ChatMessage {
  return {
    id: crypto.randomUUID(),
    roomId: room.id,
    author,
    text,
    createdAt: new Date().toISOString(),
    editedAt: null,
    deleted: false,
    parentId: null,
    reactions: [],
    files: [],
    replies: { count: 0, lastAt: null, people: [] },
    task: null,
    poll: null,
    ...changes,
  };
}

function pageOf(state: State, roomId: string, query: URLSearchParams): ChatPage {
  const all = state.chatMessages.filter((one) => one.roomId === roomId && one.parentId === null);
  const limit = Number(query.get("limit") ?? 50);
  const at = (name: string) => all.findIndex(({ id }) => id === query.get(name));
  let from = Math.max(0, all.length - limit);
  let to = all.length;
  if (query.has("before")) {
    to = at("before");
    from = Math.max(0, to - limit);
  }
  if (query.has("after")) {
    from = at("after") + 1;
    to = from + limit;
  }
  if (query.has("from")) {
    from = at("from");
  }
  if (query.has("around")) {
    from = Math.max(0, at("around") - Math.floor(limit / 2));
    to = from + limit;
  }
  return { messages: all.slice(from, to), older: from > 0, newer: to < all.length };
}

function send(state: State, room: ChatRoom, me: Person, input: SendMessageInput) {
  const message = fakeMessage(room, me, input.text, {
    parentId: input.parentId ?? null,
    files: (input.fileIds ?? []).map((id) => ({
      id,
      name: "cage.pdf",
      size: 2048,
      createdAt: new Date().toISOString(),
    })),
  });
  if (input.poll) {
    message.poll = fakePoll(input.poll.question, input.poll.options, {
      open: input.poll.open ?? false,
    });
    state.polls.push(message.poll);
  }
  state.chatMessages.push(message);
  const above = state.chatMessages.find(({ id }) => id === input.parentId);
  if (above) {
    const { count } = above.replies;
    above.replies = { count: count + 1, lastAt: message.createdAt, people: [me] };
  }
  return Response.json({ id: message.id }, { status: 201 });
}

function roomResponse(
  state: State,
  me: Person,
  route: string,
  query: URLSearchParams,
  body: unknown,
) {
  const [method, id = "", part, messageId] = route.split("/");
  const room = state.chatRooms.find((one) => one.id === id);
  if (!room) {
    return new Response(null, { status: 404 });
  }
  if (method === "PATCH") {
    room.muted = (body as { muted: boolean }).muted;
    return done();
  }
  if (part === "read") {
    room.unread = Number((body as ReadChatInput).unread ?? false);
    return done();
  }
  if (part === "threads") {
    const thread = state.chatMessages.filter(
      (one) => one.id === messageId || one.parentId === messageId,
    );
    return Response.json(thread);
  }
  if (method === "POST") {
    return send(state, room, me, body as SendMessageInput);
  }
  return Response.json(pageOf(state, id, query));
}

function makeTask(state: State, message: ChatMessage, { projectKey, title }: MessageTaskInput) {
  const task = fakeTask(projectKey, nextNumber(state.tasks, projectKey), title);
  state.tasks.push(task);
  message.task = { ...task, projectName: "" };
  return Response.json(message.task);
}

function messageResponse(state: State, me: Person, route: string, body: unknown) {
  const [method, id, part] = route.split("/");
  const message = state.chatMessages.find((one) => one.id === id);
  if (!message) {
    return new Response(null, { status: 404 });
  }
  if (part === "task") {
    return makeTask(state, message, body as MessageTaskInput);
  }
  if (part === "reactions") {
    const { emoji, on } = body as { emoji: string; on: boolean };
    message.reactions = message.reactions.filter((one) => one.emoji !== emoji);
    if (on) {
      message.reactions.push({ emoji, userIds: [me.id] });
    }
    return done();
  }
  if (method === "PATCH") {
    message.text = (body as EditMessageInput).text;
    message.editedAt = new Date().toISOString();
    return done();
  }
  state.chatMessages = state.chatMessages.filter((one) => one !== message);
  return done();
}

// Handles everything below /api/chat.
export function chatResponse(state: State, me: Person, url: string, method: string, body: unknown) {
  const [path = "", search = ""] = url.split("?");
  const query = new URLSearchParams(search);
  if (path === "/api/chat/search") {
    const words = (query.get("q") ?? "").toLowerCase();
    return Response.json(
      state.chatMessages.filter(({ text }) => text.toLowerCase().includes(words)),
    );
  }
  if (path === "/api/chat/rooms" && method === "GET") {
    return Response.json(state.chatRooms);
  }
  if (path === "/api/chat/rooms") {
    const room = fakeRoom("Jim Doe");
    state.chatRooms.push(room);
    return Response.json({ id: room.id });
  }
  if (path.startsWith("/api/chat/rooms/")) {
    const route = `${method}/${path.slice("/api/chat/rooms/".length)}`;
    return roomResponse(state, me, route, query, body);
  }
  if (path.startsWith("/api/chat/messages/")) {
    return messageResponse(
      state,
      me,
      `${method}/${path.slice("/api/chat/messages/".length)}`,
      body,
    );
  }
  if (path.startsWith("/api/chat/files/")) {
    return done();
  }
  return undefined;
}
