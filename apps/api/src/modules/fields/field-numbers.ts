import {
  and,
  asc,
  customField,
  eq,
  inArray,
  notInArray,
  projectField,
  sql,
  task,
  taskFieldValue,
  type Database,
} from "@devidian/db";

export type Writer = Parameters<Parameters<Database["transaction"]>[0]>[0];

// Hands out the next numbers of an ID field; numbers are never reused.
async function takeNumbers(tx: Writer, fieldId: string, count: number) {
  const [row] = await tx
    .update(customField)
    .set({ nextNumber: sql`${customField.nextNumber} + ${count}` })
    .where(eq(customField.id, fieldId))
    .returning({ next: customField.nextNumber });
  return (row?.next ?? count + 1) - count;
}

// Numbers the project's tasks that have no number yet, oldest first.
export async function numberProjectTasks(tx: Writer, projectId: string, fieldId: string) {
  const numbered = tx
    .select({ id: taskFieldValue.taskId })
    .from(taskFieldValue)
    .where(eq(taskFieldValue.fieldId, fieldId));
  const tasks = await tx
    .select({ id: task.id })
    .from(task)
    .where(and(eq(task.projectId, projectId), notInArray(task.id, numbered)))
    .orderBy(asc(task.number));
  if (tasks.length === 0) {
    return;
  }
  const first = await takeNumbers(tx, fieldId, tasks.length);
  await tx
    .insert(taskFieldValue)
    .values(tasks.map((found, index) => ({ taskId: found.id, fieldId, value: first + index })));
}

// Gives a task the next number of each ID field of its project.
export async function numberNewTask(tx: Writer, projectId: string, taskId: string) {
  const linked = tx
    .select({ id: projectField.fieldId })
    .from(projectField)
    .where(eq(projectField.projectId, projectId));
  const fields = await tx
    .update(customField)
    .set({ nextNumber: sql`${customField.nextNumber} + 1` })
    .where(and(eq(customField.type, "id"), inArray(customField.id, linked)))
    .returning({ id: customField.id, next: customField.nextNumber });
  if (fields.length === 0) {
    return;
  }
  await tx
    .insert(taskFieldValue)
    .values(fields.map((field) => ({ taskId, fieldId: field.id, value: field.next - 1 })))
    .onConflictDoNothing();
}
