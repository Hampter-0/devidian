import { and, asc, eq, inArray, taskAssignee, user, type Database } from "@devidian/db";
import type { Person } from "@devidian/shared";
import { follow } from "./task-followers.js";

type Writer = Parameters<Parameters<Database["transaction"]>[0]>[0];

// Everyone assigned to the given tasks, by task id, in the order they were added.
export async function assigneesByTask(db: Database, taskIds: string[]) {
  const byTask = new Map<string, Person[]>();
  if (taskIds.length === 0) {
    return byTask;
  }
  const rows = await db
    .select({ taskId: taskAssignee.taskId, id: user.id, name: user.name, image: user.image })
    .from(taskAssignee)
    .innerJoin(user, eq(user.id, taskAssignee.userId))
    .where(inArray(taskAssignee.taskId, taskIds))
    .orderBy(asc(taskAssignee.createdAt), asc(user.name));
  for (const { taskId, ...person } of rows) {
    byTask.set(taskId, [...(byTask.get(taskId) ?? []), person]);
  }
  return byTask;
}

// Replaces the assignees but keeps when the ones who stay were added.
export async function setAssignees(tx: Writer, taskId: string, userIds: string[]) {
  const current = await tx
    .select({ userId: taskAssignee.userId })
    .from(taskAssignee)
    .where(eq(taskAssignee.taskId, taskId));
  const before = current.map((row) => row.userId);
  const gone = before.filter((id) => !userIds.includes(id));
  if (gone.length > 0) {
    await tx
      .delete(taskAssignee)
      .where(and(eq(taskAssignee.taskId, taskId), inArray(taskAssignee.userId, gone)));
  }
  const now = Date.now();
  if (userIds.length > 0) {
    await tx
      .insert(taskAssignee)
      // A millisecond apart, so people added together keep the order they were picked in.
      .values(
        userIds.map((userId, index) => ({ taskId, userId, createdAt: new Date(now + index) })),
      )
      .onConflictDoNothing();
  }
  // Only the new ones, so who left the task stays off it.
  await follow(
    tx,
    taskId,
    userIds.filter((id) => !before.includes(id)),
  );
}
