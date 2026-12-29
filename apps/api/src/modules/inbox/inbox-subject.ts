import { and, chatMessage, eq, notification, sql } from "@devidian/db";
import type { VaultRef } from "../vault/vault-access.js";

export interface ChatSubject {
  chatRoomId: string;
  chatMessageId: string;
  // Given when only the last message there matters: the thread, or null for the chat itself.
  threadId?: string | null;
}

// A task, something in a vault, a message in a chat, or a decision.
export type Subject =
  | ChatSubject
  | { pollId: string }
  | { taskId: string; storyId?: string | undefined }
  | (VaultRef & { noteCommentId?: string | undefined });

export function isAbout(subject: Subject) {
  if ("taskId" in subject) {
    return eq(notification.taskId, subject.taskId);
  }
  if ("pollId" in subject) {
    return eq(notification.pollId, subject.pollId);
  }
  if ("chatRoomId" in subject) {
    return and(
      eq(notification.chatRoomId, subject.chatRoomId),
      sql`(select ${chatMessage.parentId} from ${chatMessage}
        where ${chatMessage.id} = ${notification.chatMessageId})
        is not distinct from ${subject.threadId ?? null}::uuid`,
    );
  }
  const { vaultId, folderId, noteId } = subject;
  return and(
    eq(notification.vaultId, vaultId),
    sql`${notification.folderId} is not distinct from ${folderId}`,
    sql`${notification.noteId} is not distinct from ${noteId}`,
  );
}

export function isAboutComment(subject: Subject) {
  if ("taskId" in subject) {
    return subject.storyId !== undefined;
  }
  if ("pollId" in subject) {
    return false;
  }
  if ("chatRoomId" in subject) {
    return subject.threadId === undefined;
  }
  return subject.noteCommentId !== undefined;
}
