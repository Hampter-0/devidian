import { taskFilterSchema, taskPrioritySchema, taskTypeSchema } from "@devidian/shared";
import { z } from "zod";

function listOf<T extends z.ZodType>(item: T) {
  return z.array(item).optional().catch(undefined);
}

function oneOf<const T extends readonly [string, ...string[]]>(values: T) {
  return z.enum(values).optional().catch(undefined);
}

// Past days, for when a task was created, last changed or completed.
export const DAY_RANGES = ["today", "yesterday", "week", "month"] as const;
export const DUE_RANGES = ["overdue", "today", "this-week", "next-week", "later", "none"] as const;
export const SORTS = [
  "start",
  "due",
  "created",
  "creator",
  "changed",
  "completed",
  "priority",
  "name",
  "likes",
  "project",
] as const;
export const GROUPS = ["due", "assignee", "priority", "creator", "project"] as const;

// A custom field to sort or group on.
const fieldKey = z.templateLiteral(["field:", z.string()]);
export type FieldKey = z.infer<typeof fieldKey>;

function keyOf<const T extends readonly [string, ...string[]]>(values: T) {
  return z
    .union([z.enum(values), fieldKey])
    .optional()
    .catch(undefined);
}

// How a list or board shows its tasks; kept in the address so a reload or a shared link keeps it.
export const viewSettingsSchema = z.object({
  show: taskFilterSchema.default("all"),
  // Label ids; a task shows when it has any of them.
  labels: listOf(z.string()),
  // User ids, or "none" for tasks nobody is assigned to.
  assignees: listOf(z.string()),
  creators: listOf(z.string()),
  priorities: listOf(taskPrioritySchema),
  types: listOf(taskTypeSchema),
  projects: listOf(z.string()),
  // A sprint's id, "current" or "none" for the backlog.
  sprint: z.string().optional().catch(undefined),
  mine: z.boolean().optional().catch(undefined),
  start: oneOf(DUE_RANGES),
  due: oneOf(DUE_RANGES),
  done: oneOf(DAY_RANGES),
  created: oneOf(DAY_RANGES),
  changed: oneOf(DAY_RANGES),
  // Custom field id to the values that pass: option, person or item ids, "set" or "none".
  fields: z.record(z.string(), z.array(z.string())).optional().catch(undefined),
  // No sort keeps the order tasks were dragged into; no group shows the sections.
  sort: keyOf(SORTS),
  desc: z.boolean().optional().catch(undefined),
  group: keyOf(GROUPS),
});

export type ViewSettings = z.infer<typeof viewSettingsSchema>;
export type DayRange = (typeof DAY_RANGES)[number];
export type DueRange = (typeof DUE_RANGES)[number];
export type SortKey = (typeof SORTS)[number];
export type GroupKey = (typeof GROUPS)[number];
export type SortChoice = SortKey | FieldKey;
export type GroupChoice = GroupKey | FieldKey;
export type ViewChanges = Partial<ViewSettings>;

function isEmpty(value: unknown) {
  if (value === false || (Array.isArray(value) && value.length === 0)) {
    return true;
  }
  return typeof value === "object" && value !== null && Object.keys(value).length === 0;
}

// Empty lists and switched-off options leave the address, so it stays short.
export function withChanges<T extends ViewSettings>(settings: T, changes: ViewChanges): T {
  const next: Record<string, unknown> = { ...settings, ...changes };
  for (const [key, value] of Object.entries(next)) {
    if (isEmpty(value)) {
      next[key] = undefined;
    }
  }
  return next as T;
}

// Everything the filter panel can clear; the completion filter goes back to all tasks.
export const CLEARED_FILTERS: ViewChanges = {
  show: "all",
  labels: undefined,
  assignees: undefined,
  creators: undefined,
  priorities: undefined,
  types: undefined,
  projects: undefined,
  sprint: undefined,
  mine: undefined,
  start: undefined,
  due: undefined,
  done: undefined,
  created: undefined,
  changed: undefined,
  fields: undefined,
};

// Each custom field filter counts on its own.
export function activeFilterCount(settings: ViewSettings) {
  const builtIn = Object.keys(CLEARED_FILTERS).filter((key) => {
    const value = settings[key as keyof ViewSettings];
    if (key === "show") {
      return value !== "all";
    }
    return key !== "fields" && value !== undefined;
  });
  return builtIn.length + Object.keys(settings.fields ?? {}).length;
}

export function fieldIdOfKey(key: string | undefined) {
  if (!key?.startsWith("field:")) {
    return undefined;
  }
  return key.slice("field:".length);
}

// The custom field filters with one changed; an empty list removes that filter.
export function withFieldFilter(
  settings: ViewSettings,
  fieldId: string,
  values: string[] | undefined,
) {
  const next = Object.fromEntries(
    Object.entries(settings.fields ?? {}).filter(([id]) => id !== fieldId),
  );
  if (values) {
    next[fieldId] = values;
  }
  return { fields: next };
}
