import type { Field, Label, Person } from "@devidian/shared";
import { listFields } from "./fields/fields.api.js";
import { listLabels } from "./labels.api.js";
import type { ProjectInfo } from "./task-list-context.js";
import { listAssignees } from "./tasks.api.js";

// What a view knows of the projects besides its own, by project key.
export interface OtherProjects {
  projects: Record<string, ProjectInfo>;
  labels: Record<string, Label[]>;
  people: Record<string, Person[]>;
  fields: Record<string, Field[]>;
}

async function byKey<T>(keys: string[], load: (key: string) => Promise<T>) {
  const values = await Promise.all(keys.map(load));
  return Object.fromEntries(keys.map((key, index) => [key, values[index]])) as Record<string, T>;
}

// Every project you see, as a task of the view can be in any of them or be added to it.
export async function loadOtherProjects(
  visible: ProjectInfo[],
  ownKey: string,
): Promise<OtherProjects> {
  const projects: Record<string, ProjectInfo> = {};
  for (const { key, name, color, isPrivate } of visible) {
    projects[key] = { key, name, color, isPrivate };
  }
  const keys = Object.keys(projects).filter((key) => key !== ownKey);
  const [labels, people, fields] = await Promise.all([
    byKey<Label[]>(keys, listLabels),
    byKey<Person[]>(keys, listAssignees),
    byKey<Field[]>(keys, listFields),
  ]);
  return { projects, labels, people, fields };
}
