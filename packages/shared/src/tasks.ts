import { z } from "zod";
import { fieldValueSchema } from "./fields.js";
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
  // Which project the task is in; My tasks shows tasks from several.
  projectKey: z.string(),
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
  completedAt: z.iso.datetime().nullable(),
  createdById: z.string().nullable(),
  createdAt: z.iso.datetime(),
  // Last time anything about the task changed, for sorting and filtering.
  updatedAt: z.iso.datetime(),
  // Custom field values by field id, worked out ones such as formulas included.
  fields: z.record(z.string(), fieldValueSchema),
  // Names for what reference fields point to, by id, such as "DEV-3 Fix the login".
  fieldLabels: z.record(z.string(), z.string()),
});

// A task in My tasks, with the project it belongs to.
// Null for your own tasks, which belong to no project you can see.
export const myTaskSchema = taskSchema.extend({
  project: z.object({ key: z.string(), name: z.string(), color: z.string() }).nullable(),
});

// Where a task from another project goes in your My tasks.
// Moves a task and its subtasks to another project, or back to only you with your own key.
export const moveTaskSchema = z.object({ projectKey: z.string().min(1) });
export type MoveTaskInput = z.infer<typeof moveTaskSchema>;

export const placeTaskSchema = z.object({
  sectionId: z.uuid().nullable(),
  position: z.number(),
});
export type PlaceTaskInput = z.infer<typeof placeTaskSchema>;

// Your own tasks (in your personal project) and the ones assigned to you elsewhere.
export const myTasksSchema = z.object({
  personalKey: z.string(),
  tasks: z.array(myTaskSchema),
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
    // Null makes a subtask a task of its own again.
    parentId: z.uuid().nullable(),
    position: z.number(),
  })
  .partial();

export type Task = z.infer<typeof taskSchema>;
export type MyTask = z.infer<typeof myTaskSchema>;
export type MyTasks = z.infer<typeof myTasksSchema>;
export type TaskFilter = z.infer<typeof taskFilterSchema>;
export type TaskPriority = z.infer<typeof taskPrioritySchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

// e.g. taskRef("DEV", 42) is "DEV-42".
export function taskRef(projectKey: string, number: number) {
  return `${projectKey}-${String(number)}`;
}
