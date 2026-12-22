import { taskCollaborator } from "@devidian/db";
import type { Writer } from "./task-numbering.js";

// For who follows a task by making it or having it assigned; that alone doesn't open it to them.
export async function follow(tx: Writer, taskId: string, userIds: string[]) {
  if (userIds.length === 0) {
    return;
  }
  await tx
    .insert(taskCollaborator)
    .values(userIds.map((userId) => ({ taskId, userId, grantsAccess: false })))
    .onConflictDoNothing();
}
