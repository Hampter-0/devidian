import { z } from "zod";
import { labelSchema } from "./labels.js";
import { personSchema } from "./people.js";

export const TASK_TITLE_MAX = 500;
export const TASK_DESCRIPTION_MAX = 50_000;

export const taskFilterSchema = z.enum(["incomplete", "completed", "all"]);

// Matches the task_priority enum in the database, from lowest to highest.
export const TASK_PRIORITIES = ["none", "low", "medium", "high", "urgent"] as const;
export const taskPrioritySchema = z.enum(TASK_PRIORITIES);

// The usual sprint points; the API accepts any whole number up to the maximum.
export const ESTIMATE_POINTS = [1, 2, 3, 5, 8, 13, 21] as const;
export const ESTIMATE_MAX = 100;
const estimate = z.number().int().min(0).max(ESTIMATE_MAX).nullable();

const title = z
  .string()
  .trim()
  .min(1, "Give the task a name")
  .max(TASK_TITLE_MAX, `Keep it under ${String(TASK_TITLE_MAX)} characters`);

export const taskSchema = z.object({
  id: z.string(),
  number: z.number().int(),
  sectionId: z.string().nullable(),
  parentId: z.string().nullable(),
  position: z.number(),
  title: z.string(),
  description: z.string(),
  completed: z.boolean(),
  assignees: z.array(personSchema),
  labels: z.array(labelSchema),
  dueDate: z.iso.date().nullable(),
  priority: taskPrioritySchema,
  estimate,
  createdAt: z.iso.datetime(),
});

export const createTaskSchema = z.object({
  title,
  sectionId: z.uuid().nullable().optional(),
  parentId: z.uuid().optional(),
});

export const updateTaskSchema = z
  .object({
    title,
    description: z.string().max(TASK_DESCRIPTION_MAX),
    completed: z.boolean(),
    assigneeIds: z.array(z.uuid()).max(50),
    labelIds: z.array(z.uuid()).max(50),
    dueDate: z.iso.date().nullable(),
    priority: taskPrioritySchema,
    estimate,
    sectionId: z.uuid().nullable(),
    position: z.number(),
  })
  .partial();

export type Task = z.infer<typeof taskSchema>;
export type TaskFilter = z.infer<typeof taskFilterSchema>;
export type TaskPriority = z.infer<typeof taskPrioritySchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

// e.g. taskRef("DEV", 42) is "DEV-42".
export function taskRef(projectKey: string, number: number) {
  return `${projectKey}-${String(number)}`;
}
