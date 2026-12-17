import { and, eq, task, taskFieldValue, type Database } from "@devidian/db";
import type { FieldValue } from "@devidian/shared";

export interface FieldValuesRepository {
  taskId: (projectId: string, number: number) => Promise<string | undefined>;
  // Null clears the value.
  set: (taskId: string, fieldId: string, value: FieldValue) => Promise<void>;
}

export function createFieldValuesRepository(db: Database): FieldValuesRepository {
  return {
    taskId: async (projectId, number) => {
      const [row] = await db
        .select({ id: task.id })
        .from(task)
        .where(and(eq(task.projectId, projectId), eq(task.number, number)));
      return row?.id;
    },
    set: async (taskId, fieldId, value) => {
      await db.transaction(async (tx) => {
        const where = and(eq(taskFieldValue.taskId, taskId), eq(taskFieldValue.fieldId, fieldId));
        if (value === null) {
          await tx.delete(taskFieldValue).where(where);
        }
        if (value !== null) {
          await tx
            .insert(taskFieldValue)
            .values({ taskId, fieldId, value })
            .onConflictDoUpdate({
              target: [taskFieldValue.taskId, taskFieldValue.fieldId],
              set: { value },
            });
        }
        await tx.update(task).set({ updatedAt: new Date() }).where(eq(task.id, taskId));
      });
    },
  };
}
