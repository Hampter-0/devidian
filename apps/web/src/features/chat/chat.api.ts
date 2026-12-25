import {
  chatMessageSchema,
  chatPageSchema,
  chatRoomsSchema,
  taskLinkSchema,
  type ChatPageQuery,
  type EditMessageInput,
  type MessageTaskInput,
  type ReadChatInput,
  type SendMessageInput,
} from "@devidian/shared";
import { z } from "zod";
import { apiFetch } from "../../lib/api.js";

const idSchema = z.object({ id: z.string() });
const messagesSchema = z.array(chatMessageSchema);

const roomPath = (roomId: string) => `/api/chat/rooms/${roomId}`;
const messagePath = (id: string) => `/api/chat/messages/${id}`;

export async function listRooms() {
  return chatRoomsSchema.parse(await (await apiFetch("/api/chat/rooms")).json());
}

export async function startChat(userIds: string[]) {
  const response = await apiFetch("/api/chat/rooms", "POST", { userIds });
  return idSchema.parse(await response.json()).id;
}

export async function muteRoom(roomId: string, muted: boolean) {
  await apiFetch(roomPath(roomId), "PATCH", { muted });
}

export async function readRoom(roomId: string, input: ReadChatInput) {
  await apiFetch(`${roomPath(roomId)}/read`, "PUT", input);
}

export async function getMessages(roomId: string, query: Partial<ChatPageQuery>) {
  const params = new URLSearchParams(
    Object.entries(query).map(([name, value]) => [name, String(value)]),
  );
  const response = await apiFetch(`${roomPath(roomId)}/messages?${params.toString()}`);
  return chatPageSchema.parse(await response.json());
}

export async function getThread(roomId: string, id: string) {
  const response = await apiFetch(`${roomPath(roomId)}/threads/${id}`);
  return messagesSchema.parse(await response.json());
}

export async function searchMessages(text: string) {
  const response = await apiFetch(
    `/api/chat/search?${new URLSearchParams({ q: text }).toString()}`,
  );
  return messagesSchema.parse(await response.json());
}

export async function sendMessage(roomId: string, input: SendMessageInput) {
  const response = await apiFetch(`${roomPath(roomId)}/messages`, "POST", input);
  return idSchema.parse(await response.json()).id;
}

export async function editMessage(id: string, input: EditMessageInput) {
  await apiFetch(messagePath(id), "PATCH", input);
}

export async function deleteMessage(id: string) {
  await apiFetch(messagePath(id), "DELETE");
}

export async function reactTo(id: string, emoji: string, on: boolean) {
  await apiFetch(`${messagePath(id)}/reactions`, "PUT", { emoji, on });
}

export async function makeTaskOf(id: string, input: MessageTaskInput) {
  const response = await apiFetch(`${messagePath(id)}/task`, "POST", input);
  return taskLinkSchema.parse(await response.json());
}

export function chatUploadUrl(roomId: string, name: string) {
  return `${roomPath(roomId)}/files?${new URLSearchParams({ name }).toString()}`;
}

export async function deleteChatFile(id: string) {
  await apiFetch(`/api/chat/files/${id}`, "DELETE");
}
