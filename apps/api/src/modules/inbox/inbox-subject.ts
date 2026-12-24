import { and, eq, notification, sql } from "@devidian/db";
import type { VaultRef } from "../vault/vault-access.js";

// A task, or something in a vault.
export type Subject =
  | { taskId: string; storyId?: string | undefined }
  | (VaultRef & { noteCommentId?: string | undefined });

export function isAbout(subject: Subject) {
  if ("taskId" in subject) {
    return eq(notification.taskId, subject.taskId);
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
  return subject.noteCommentId !== undefined;
}
