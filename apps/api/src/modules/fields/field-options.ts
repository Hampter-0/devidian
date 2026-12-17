import { and, customFieldOption, eq, inArray, taskFieldValue } from "@devidian/db";
import type { Writer } from "./field-numbers.js";

export interface OptionInput {
  id?: string | undefined;
  name: string;
  color: string;
}

// The value without the removed options; undefined when nothing changes, null when it empties.
function withoutOptions(value: unknown, removed: Set<string>) {
  if (typeof value === "string") {
    if (!removed.has(value)) {
      return undefined;
    }
    return null;
  }
  if (!Array.isArray(value)) {
    return undefined;
  }
  const kept: unknown[] = value.filter((item) => typeof item !== "string" || !removed.has(item));
  if (kept.length === value.length) {
    return undefined;
  }
  if (kept.length === 0) {
    return null;
  }
  return kept;
}

async function clearOptionValues(tx: Writer, fieldId: string, removed: Set<string>) {
  const rows = await tx
    .select({ taskId: taskFieldValue.taskId, value: taskFieldValue.value })
    .from(taskFieldValue)
    .where(eq(taskFieldValue.fieldId, fieldId));
  for (const row of rows) {
    const value = withoutOptions(row.value, removed);
    const where = and(eq(taskFieldValue.taskId, row.taskId), eq(taskFieldValue.fieldId, fieldId));
    if (value === null) {
      await tx.delete(taskFieldValue).where(where);
    }
    if (value) {
      await tx.update(taskFieldValue).set({ value }).where(where);
    }
  }
}

// Options keep their id, so values that use them stay; values of removed options are cleared.
export async function replaceOptions(tx: Writer, fieldId: string, options: OptionInput[]) {
  const existing = await tx
    .select({ id: customFieldOption.id })
    .from(customFieldOption)
    .where(eq(customFieldOption.fieldId, fieldId));
  const existingIds = new Set(existing.map((option) => option.id));
  const keptIds = new Set(options.flatMap((option) => option.id ?? []));
  const removed = new Set([...existingIds].filter((id) => !keptIds.has(id)));
  if (removed.size > 0) {
    await tx.delete(customFieldOption).where(inArray(customFieldOption.id, [...removed]));
    await clearOptionValues(tx, fieldId, removed);
  }
  for (const [position, { id, name, color }] of options.entries()) {
    if (id && existingIds.has(id)) {
      await tx
        .update(customFieldOption)
        .set({ name, color, position })
        .where(eq(customFieldOption.id, id));
      continue;
    }
    await tx.insert(customFieldOption).values({ fieldId, name, color, position });
  }
}
