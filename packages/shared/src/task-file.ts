import { z } from "zod";
import {
  ESTIMATE_MAX,
  TASK_DESCRIPTION_MAX,
  TASK_TITLE_MAX,
  taskPrioritySchema,
  taskTypeSchema,
  timeOfDaySchema,
} from "./tasks.js";

export const TASK_FILE = "devidian-tasks";
export const TASK_FILE_MAX = 5000;

const base = {
  title: z.string().trim().min(1).max(TASK_TITLE_MAX),
  // Markdown.
  description: z.string().max(TASK_DESCRIPTION_MAX).default(""),
  // By email.
  assignees: z.array(z.string().trim().toLowerCase()).max(50).default([]),
  labels: z.array(z.string().trim().min(1).max(50)).max(50).default([]),
  startDate: z.iso.date().nullable().default(null),
  startTime: timeOfDaySchema.nullable().default(null),
  dueDate: z.iso.date().nullable().default(null),
  dueTime: timeOfDaySchema.nullable().default(null),
  type: taskTypeSchema.default("task"),
  priority: taskPrioritySchema.default("none"),
  estimate: z.number().int().min(0).max(ESTIMATE_MAX).nullable().default(null),
  completed: z.boolean().default(false),
};

export const fileSubtaskSchema = z.object(base);
export const fileTaskSchema = z.object({
  ...base,
  // By name; without one it goes above the first section.
  section: z.string().trim().max(200).nullable().default(null),
  // Looked at one by one, so a mistake in one doesn't stop the others.
  subtasks: z.array(z.unknown()).max(500).default([]),
});

export const taskFileSchema = z.object({
  format: z.literal(TASK_FILE),
  version: z.literal(1),
  // In the order they are shown, also the empty ones.
  sections: z.array(z.string().trim().min(1).max(200)).max(500).default([]),
  tasks: z.array(z.unknown()).max(TASK_FILE_MAX),
});

export const importTasksSchema = z.object({
  file: z.unknown(),
  // Only tells what would happen.
  dryRun: z.boolean(),
});

export const taskImportSchema = z.object({
  tasks: z.number().int(),
  subtasks: z.number().int(),
  // The new ones.
  sections: z.array(z.string()),
  labels: z.array(z.string()),
  skipped: z.array(z.object({ task: z.string(), reason: z.string() })),
});

export type FileTask = z.infer<typeof fileTaskSchema>;
export type FileSubtask = z.infer<typeof fileSubtaskSchema>;
export type TaskImport = z.infer<typeof taskImportSchema>;
