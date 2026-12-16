import { z } from "zod";
import { personSchema } from "./people.js";

export const TASK_TITLE_MAX = 500;
export const TASK_DESCRIPTION_MAX = 50_000;

export const taskFilterSchema = z.enum(["incomplete", "completed", "all"]);

const title = z
  .string()
  .trim()
  .min(1, "Give the task a name")
  .max(TASK_TITLE_MAX, `Keep it under ${String(TASK_TITLE_MAX)} characters`);

export const taskSchema = z.object({
  id: z.string(),
  number: z.number().int(),
  sectionId: z.string().nullable(),
  position: z.number(),
  title: z.string(),
  description: z.string(),
  completed: z.boolean(),
  assignees: z.array(personSchema),
  dueDate: z.iso.date().nullable(),
  createdAt: z.iso.datetime(),
});

export const createTaskSchema = z.object({ title, sectionId: z.uuid().nullable().optional() });

export const updateTaskSchema = z
  .object({
    title,
    description: z.string().max(TASK_DESCRIPTION_MAX),
    completed: z.boolean(),
    assigneeIds: z.array(z.uuid()).max(50),
    dueDate: z.iso.date().nullable(),
    sectionId: z.uuid().nullable(),
    position: z.number(),
  })
  .partial();

export type Task = z.infer<typeof taskSchema>;
export type TaskFilter = z.infer<typeof taskFilterSchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

// e.g. taskRef("DEV", 42) is "DEV-42".
export function taskRef(projectKey: string, number: number) {
  return `${projectKey}-${String(number)}`;
}
