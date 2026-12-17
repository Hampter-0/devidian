import type { FieldChoice, FieldValue, ReferenceSource, SessionUser, Task } from "@devidian/shared";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { TasksRepository } from "../tasks/tasks.repository.js";
import { checkValue } from "./field-value-check.js";
import type { FieldValuesRepository } from "./field-values.repository.js";
import type { FieldsRepository } from "./fields.repository.js";
import type { ReferencesRepository } from "./references.repository.js";

type Projects = Pick<ProjectsRepository, "findVisible" | "listVisible">;
type Fields = Pick<FieldsRepository, "forProject">;
type Tasks = Pick<TasksRepository, "find">;

export interface FieldValuesService {
  set: (
    actor: SessionUser,
    target: { key: string; number: number; fieldId: string },
    value: FieldValue,
  ) => Promise<Task | { error: string } | undefined>;
  // What a reference field can point to, by name.
  choices: (actor: SessionUser, source: ReferenceSource, query: string) => Promise<FieldChoice[]>;
}

export function createFieldValuesService(
  projects: Projects,
  fields: Fields,
  values: FieldValuesRepository,
  references: ReferencesRepository,
  tasks: Tasks,
): FieldValuesService {
  async function visibleProjectIds(actor: SessionUser) {
    const [open, archived] = await Promise.all([
      projects.listVisible(actor.id, false),
      projects.listVisible(actor.id, true),
    ]);
    return [...open, ...archived].map((found) => found.id);
  }

  return {
    set: async (actor, { key, number, fieldId }, raw) => {
      const project = await projects.findVisible(actor.id, key.toUpperCase());
      const field = project && (await fields.forProject(project.id)).find((f) => f.id === fieldId);
      const taskId = project && (await values.taskId(project.id, number));
      if (!project || !field || !taskId) {
        return undefined;
      }
      const checked = await checkValue(field, raw, {
        existingUsers: references.existingUsers,
        existingReferents: async (source, ids) =>
          references.existing(source, ids, await visibleProjectIds(actor)),
      });
      if ("error" in checked) {
        return checked;
      }
      await values.set(taskId, fieldId, checked.value);
      return tasks.find(project.id, number);
    },
    choices: async (actor, source, query) => {
      const open = await projects.listVisible(actor.id, false);
      return references.choices(
        source,
        query,
        open.map((found) => found.id),
      );
    },
  };
}
