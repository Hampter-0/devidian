import { z } from "zod";
import { cardImageSchema } from "./attachments.js";
import { fieldValueSchema } from "./fields.js";
import { labelSchema } from "./labels.js";
import { personSchema } from "./people.js";
import { repeatSchema } from "./repeat.js";
import { taskSprintSchema } from "./sprints.js";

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

export const TASK_TYPES = ["task", "milestone", "approval"] as const;
export const taskTypeSchema = z.enum(TASK_TYPES);
export const APPROVALS = ["pending", "approved", "changes_requested", "rejected"] as const;
export const approvalSchema = z.enum(APPROVALS);

// A time on the clock, such as 09:30, that is the same wherever you are, like the day it goes with.
export const timeOfDaySchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 09:30");

// Everything the date picker sets.
const dates = {
  dueDate: z.iso.date().nullable(),
  startDate: z.iso.date().nullable(),
  dueTime: timeOfDaySchema.nullable(),
  startTime: timeOfDaySchema.nullable(),
  // A repeating task leaves a copy with its next date behind once it is completed.
  repeat: repeatSchema.nullable(),
};

// Enough of another task to name it and link to it.
export const taskLinkSchema = z.object({
  id: z.string(),
  projectKey: z.string(),
  number: z.number().int(),
  title: z.string(),
  completed: z.boolean(),
  // The project to show behind the name; empty for a task without one.
  projectName: z.string(),
});

// A project a task is in, with the section it has there.
export const taskProjectSchema = z.object({
  key: z.string(),
  name: z.string(),
  color: z.string(),
  sectionId: z.string().nullable(),
});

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
  ...dates,
  type: taskTypeSchema,
  approval: approvalSchema,
  // Everyone in the workspace can open it, whatever project it is in.
  isPublic: z.boolean(),
  // The projects it is in that you can see, its own first; none for a task without a project.
  projects: z.array(taskProjectSchema),
  // Null in the backlog and for subtasks, which go along with their task.
  sprint: taskSprintSchema.nullable(),
  collaborators: z.array(personSchema),
  // Who likes it, by user id.
  likes: z.array(z.string()),
  commentCount: z.number(),
  attachmentCount: z.number(),
  cardImage: cardImageSchema,
  // Its images, those inside texts too, oldest first.
  images: z.array(z.object({ id: z.string(), name: z.string() })),
  blockedBy: z.array(taskLinkSchema),
  blocking: z.array(taskLinkSchema),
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

// Where a task goes in your My tasks, or in a project it is in besides its own.
export const placeTaskSchema = z.object({
  sectionId: z.uuid().nullable(),
  position: z.number(),
});
export type PlaceTaskInput = z.infer<typeof placeTaskSchema>;

// Your own tasks (in your personal project) and the ones assigned to you elsewhere.
export const myTasksSchema = z.object({
  personalKey: z.string(),
  tasks: z.array(taskSchema),
});

export const createTaskSchema = z.object({
  title,
  sectionId: z.uuid().nullable().optional(),
  parentId: z.uuid().optional(),
  dueDate: z.iso.date().optional(),
  // "current" is the active sprint, or the backlog when there is none.
  sprintId: z.union([z.uuid(), z.literal("current")]).optional(),
});

export const updateTaskSchema = z
  .object({
    title,
    description: z.string().max(TASK_DESCRIPTION_MAX),
    completed: z.boolean(),
    assigneeIds: z.array(z.uuid()).max(50),
    labelIds: z.array(z.uuid()).max(50),
    ...dates,
    type: taskTypeSchema,
    approval: approvalSchema,
    isPublic: z.boolean(),
    cardImage: cardImageSchema,
    priority: taskPrioritySchema,
    estimate,
    sectionId: z.uuid().nullable(),
    // Null is the backlog.
    sprintId: z.uuid().nullable(),
    // Null makes a subtask a task of its own again.
    parentId: z.uuid().nullable(),
    position: z.number(),
  })
  .partial();

export type Task = z.infer<typeof taskSchema>;
export type TaskDates = Pick<Task, keyof typeof dates>;
export type TaskType = z.infer<typeof taskTypeSchema>;
export type Approval = z.infer<typeof approvalSchema>;
export type TaskLink = z.infer<typeof taskLinkSchema>;
export type TaskProject = z.infer<typeof taskProjectSchema>;
export type MyTasks = z.infer<typeof myTasksSchema>;
export type TaskFilter = z.infer<typeof taskFilterSchema>;
export type TaskPriority = z.infer<typeof taskPrioritySchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

// e.g. taskRef("DEV", 42) is "DEV-42".
export function taskRef(projectKey: string, number: number) {
  return `${projectKey}-${String(number)}`;
}
