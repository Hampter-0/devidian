import { z } from "zod";

export const SPRINT_NAME_MAX = 100;
export const SPRINT_GOAL_MAX = 500;

export const sprintStateSchema = z.enum(["planned", "active", "completed"]);

export const sprintSchema = z.object({
  id: z.string(),
  name: z.string(),
  goal: z.string(),
  // The first and last day; a planned sprint can do without until it starts.
  startDate: z.iso.date().nullable(),
  endDate: z.iso.date().nullable(),
  state: sprintStateSchema,
  completedAt: z.iso.datetime().nullable(),
  // What was in it when it started; null before that, and for sprints from before this was kept.
  planned: z.object({ tasks: z.number().int(), points: z.number().int() }).nullable(),
});

// Enough of a task's sprint to name it and filter on it.
export const taskSprintSchema = sprintSchema.pick({
  id: true,
  name: true,
  startDate: true,
  endDate: true,
  state: true,
});

const fields = {
  name: z
    .string()
    .trim()
    .min(1, "Give the sprint a name")
    .max(SPRINT_NAME_MAX, `Keep it under ${String(SPRINT_NAME_MAX)} characters`),
  goal: z.string().trim().max(SPRINT_GOAL_MAX),
  startDate: z.iso.date().nullable(),
  endDate: z.iso.date().nullable(),
};

interface Days {
  startDate?: string | null;
  endDate?: string | null;
}

export function endsAfterStart({ startDate, endDate }: Days) {
  return !startDate || !endDate || startDate <= endDate;
}

const ORDER = { path: ["endDate"], message: "The end can't be before the start" };

// Without a name it gets the next number, such as "Sprint 4".
export const createSprintSchema = z.object(fields).partial().refine(endsAfterStart, ORDER);
export const updateSprintSchema = createSprintSchema;

export const startSprintSchema = z
  .object({ startDate: z.iso.date(), endDate: z.iso.date() })
  .refine(endsAfterStart, ORDER);

// Where its open tasks go: another sprint, or null for the backlog.
export const completeSprintSchema = z.object({ moveTo: z.uuid().nullable() });

export type SprintState = z.infer<typeof sprintStateSchema>;
export type Sprint = z.infer<typeof sprintSchema>;
export type TaskSprint = z.infer<typeof taskSprintSchema>;
export type CreateSprintInput = z.infer<typeof createSprintSchema>;
export type UpdateSprintInput = z.infer<typeof updateSprintSchema>;
export type StartSprintInput = z.infer<typeof startSprintSchema>;
export type CompleteSprintInput = z.infer<typeof completeSprintSchema>;
