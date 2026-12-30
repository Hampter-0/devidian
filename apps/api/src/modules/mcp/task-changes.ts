import { taskPrioritySchema, type UpdateTaskInput } from "@devidian/shared";
import { z } from "zod";
import type { ApiClient } from "./api-client.js";
import { findByName } from "./find-by-name.js";
import type { ProjectDetails } from "./project-details.js";
import { openTask } from "./task-ref.js";
import type { ToolParts } from "./tool-parts.js";
import { ToolProblem } from "./tool-problem.js";

const day = z.iso.date().nullable().optional();

// What can be filled in for a new task and changed later.
export const taskInput = {
  description: z.string().optional().describe("Markdown; replaces the whole description"),
  assignees: z
    .array(z.string())
    .optional()
    .describe('Names, or "me"; replaces who is assigned now'),
  labels: z.array(z.string()).optional().describe("Names of labels; replaces those it has"),
  priority: taskPrioritySchema.optional(),
  estimate: z.number().int().min(0).nullable().optional().describe("Points"),
  startDate: day.describe("Such as 2027-01-31, or null for none"),
  dueDate: day.describe("Such as 2027-01-31, or null for none"),
  section: z.string().nullable().optional().describe("The name of a section, or null for none"),
  sprint: z.string().optional().describe('A name, "current", or "backlog"'),
  parent: z
    .string()
    .nullable()
    .optional()
    .describe("The task this is a subtask of, such as DEV-42; null for none"),
};

type TaskInput = z.infer<z.ZodObject<typeof taskInput>>;

export function sprintId(wanted: string | undefined, { sprints }: Pick<ProjectDetails, "sprints">) {
  if (wanted === undefined) {
    return undefined;
  }
  if (wanted === "backlog") {
    return null;
  }
  if (wanted !== "current") {
    return findByName(sprints, wanted, "sprint").id;
  }
  const active = sprints.find(({ state }) => state === "active");
  if (!active) {
    throw new ToolProblem("There is no active sprint in this project.");
  }
  return active.id;
}

function sectionId(wanted: string | null | undefined, { sections }: ProjectDetails) {
  return wanted && findByName(sections, wanted, "section").id;
}

async function parentId(api: ApiClient, wanted: string | null | undefined) {
  return wanted && (await openTask(api, wanted)).task.id;
}

export function personIds(names: string[], { people }: ProjectDetails, me: ToolParts["me"]) {
  return names.map((name) => {
    if (name === "me") {
      return me.id;
    }
    return findByName(people, name, "person").id;
  });
}

// Looks up every name before anything is saved, so a wrong one leaves nothing half done.
export async function changesFrom(
  { assignees, labels, section, sprint, parent, ...rest }: TaskInput,
  details: ProjectDetails,
  { api, me }: Pick<ToolParts, "api" | "me">,
): Promise<UpdateTaskInput> {
  const changes = {
    ...rest,
    assigneeIds: assignees && personIds(assignees, details, me),
    labelIds: labels?.map((name) => findByName(details.labels, name, "label").id),
    sectionId: sectionId(section, details),
    sprintId: sprintId(sprint, details),
    parentId: await parentId(api, parent),
  };
  return Object.fromEntries(Object.entries(changes).filter(([, value]) => value !== undefined));
}
