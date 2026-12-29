import {
  fieldSchema,
  labelSchema,
  personSchema,
  sectionSchema,
  sprintSchema,
  type Field,
  type Label,
  type Person,
  type Section,
  type Sprint,
} from "@devidian/shared";
import { z } from "zod";
import type { ApiClient } from "./api-client.js";
import { ToolProblem } from "./tool-problem.js";

export interface ProjectDetails {
  sections: Section[];
  sprints: Sprint[];
  labels: Label[];
  fields: Field[];
  // Who its tasks can go to.
  people: Person[];
}

export const projectUrl = (key: string) => `/api/projects/${encodeURIComponent(key.toUpperCase())}`;

export async function projectDetails(api: ApiClient, key: string): Promise<ProjectDetails> {
  const url = projectUrl(key);
  const [sections, sprints, labels, fields, people] = await Promise.all([
    api.get(z.array(sectionSchema), `${url}/sections`),
    api.get(z.array(sprintSchema), `${url}/sprints`),
    api.get(z.array(labelSchema), `${url}/labels`),
    api.get(z.array(fieldSchema), `${url}/fields`),
    api.get(z.array(personSchema), `${url}/assignees`),
  ]);
  return { sections, sprints, labels, fields, people };
}

// Someone can see a task that was shared or made public without its project.
export async function detailsOrNone(api: ApiClient, key: string): Promise<ProjectDetails> {
  try {
    return await projectDetails(api, key);
  } catch (error) {
    if (error instanceof ToolProblem) {
      return { sections: [], sprints: [], labels: [], fields: [], people: [] };
    }
    throw error;
  }
}
