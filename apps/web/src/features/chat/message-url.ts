import type { ChatMessage } from "@devidian/shared";

// Where a message is, as part of an address.
export function messagePlace({ id, parentId }: Pick<ChatMessage, "id" | "parentId">) {
  return { message: id, thread: parentId ?? undefined };
}

// The address that leads to a message.
export function messageUrl(message: Pick<ChatMessage, "id" | "parentId" | "roomId">) {
  const url = new URL(`/chat/${message.roomId}`, window.location.origin);
  url.searchParams.set("message", message.id);
  if (message.parentId) {
    url.searchParams.set("thread", message.parentId);
  }
  return url.href;
}
