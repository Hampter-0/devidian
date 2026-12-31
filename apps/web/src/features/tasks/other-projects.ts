import { projectPartsSchema, type Field, type Label, type Person } from "@devidian/shared";
import { apiFetch } from "../../lib/api.js";
import type { ProjectInfo } from "./task-list-context.js";

// What a view knows of the projects besides its own, by project key.
export interface OtherProjects {
  projects: Record<string, ProjectInfo>;
  labels: Record<string, Label[]>;
  people: Record<string, Person[]>;
  fields: Record<string, Field[]>;
}

async function listProjectParts() {
  const response = await apiFetch("/api/project-parts");
  return projectPartsSchema.parse(await response.json());
}

// Every project you see, as a task of the view can be in any of them or be added to it.
export async function loadOtherProjects(
  visible: ProjectInfo[],
  ownKey: string,
): Promise<OtherProjects> {
  const others: OtherProjects = { projects: {}, labels: {}, people: {}, fields: {} };
  for (const { key, name, color, isPrivate } of visible) {
    others.projects[key] = { key, name, color, isPrivate };
  }
  const parts = await listProjectParts();
  const everyone = new Map(parts.people.map((person) => [person.id, person]));
  for (const [key, { labels, peopleIds, fields }] of Object.entries(parts.projects)) {
    if (key !== ownKey) {
      others.labels[key] = labels;
      others.people[key] = peopleIds.flatMap((id) => everyone.get(id) ?? []);
      others.fields[key] = fields;
    }
  }
  return others;
}
