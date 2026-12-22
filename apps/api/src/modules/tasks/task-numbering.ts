import { and, eq, project, sql, task, taskNumber, taskProject, type Database } from "@devidian/db";

export type Writer = Parameters<Parameters<Database["transaction"]>[0]>[0];

export async function nextNumber(tx: Writer, projectId: string) {
  const [counter] = await tx
    .update(project)
    .set({ taskCounter: sql`${project.taskCounter} + 1` })
    .where(eq(project.id, projectId))
    .returning({ number: project.taskCounter });
  return counter?.number ?? 1;
}

// The number a task gets in a project: the one it had there before, or the next free one.
export async function numberIn(tx: Writer, projectId: string, taskId: string) {
  const [earlier] = await tx
    .select({ number: taskNumber.number })
    .from(taskNumber)
    .where(and(eq(taskNumber.projectId, projectId), eq(taskNumber.taskId, taskId)));
  return earlier?.number ?? nextNumber(tx, projectId);
}

export async function rememberNumber(
  tx: Writer,
  projectId: string,
  taskId: string,
  number: number,
) {
  await tx.insert(taskNumber).values({ projectId, taskId, number }).onConflictDoNothing();
}

// Below every task the project shows, its own and the ones shared with other projects.
export async function endPosition(tx: Writer, projectId: string) {
  const [own] = await tx
    .select({ position: sql<number>`coalesce(max(${task.position}), 0)` })
    .from(task)
    .where(eq(task.projectId, projectId));
  const [linked] = await tx
    .select({ position: sql<number>`coalesce(max(${taskProject.position}), 0)` })
    .from(taskProject)
    .where(eq(taskProject.projectId, projectId));
  return Math.max(own?.position ?? 0, linked?.position ?? 0) + 1;
}
