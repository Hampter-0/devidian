import { and, asc, eq, inArray, label, notInArray, taskLabel, type Database } from "@devidian/db";
import type { Label } from "@devidian/shared";

type Writer = Parameters<Parameters<Database["transaction"]>[0]>[0];

// The labels of the given tasks, by task id, in name order.
export async function labelsByTask(db: Database, taskIds: string[]) {
  const byTask = new Map<string, Label[]>();
  if (taskIds.length === 0) {
    return byTask;
  }
  const rows = await db
    .select({ taskId: taskLabel.taskId, id: label.id, name: label.name, color: label.color })
    .from(taskLabel)
    .innerJoin(label, eq(label.id, taskLabel.labelId))
    .where(inArray(taskLabel.taskId, taskIds))
    .orderBy(asc(label.name));
  for (const { taskId, ...found } of rows) {
    byTask.set(taskId, [...(byTask.get(taskId) ?? []), found]);
  }
  return byTask;
}

export async function setLabels(tx: Writer, taskId: string, labelIds: string[]) {
  if (labelIds.length === 0) {
    await tx.delete(taskLabel).where(eq(taskLabel.taskId, taskId));
    return;
  }
  await tx
    .delete(taskLabel)
    .where(and(eq(taskLabel.taskId, taskId), notInArray(taskLabel.labelId, labelIds)));
  await tx
    .insert(taskLabel)
    .values(labelIds.map((labelId) => ({ taskId, labelId })))
    .onConflictDoNothing();
}
