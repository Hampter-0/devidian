import type { ChatMessage } from "@devidian/shared";

export function lastOwn(messages: ChatMessage[], userId: string) {
  return messages.findLast(({ author, deleted }) => author?.id === userId && !deleted);
}
