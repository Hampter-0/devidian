import type { FieldChoice, FieldValue, ReferenceSource, SessionUser, Task } from "@devidian/shared";
import type { TaskNotices } from "../inbox/task-notices.js";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { TaskPresenter } from "../tasks/task-presenter.js";
import type { TasksRepository } from "../tasks/tasks.repository.js";
import type { WebhookEvents } from "../webhooks/webhook-events.js";
import { checkValue } from "./field-value-check.js";
import type { FieldValuesRepository } from "./field-values.repository.js";
import type { FieldsRepository } from "./fields.repository.js";
import type { ReferencesRepository } from "./references.repository.js";

type Projects = Pick<ProjectsRepository, "listVisible">;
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
  access: TaskAccessRepository,
  present: TaskPresenter,
  notices: Pick<TaskNotices, "fieldChanged">,
  events: Pick<WebhookEvents, "touched">,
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
      const place = await access.byRef(key, number);
      if (!place || !(await access.visible(actor.id, [place.id])).has(place.id)) {
        return undefined;
      }
      const lists = await Promise.all((await access.projectIds(place.id)).map(fields.forProject));
      const field = lists.flat().find((found) => found.id === fieldId);
      if (!field) {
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
      await values.set(place.id, fieldId, checked.value);
      await notices.fieldChanged(actor.id, place.id, field);
      await events.touched(actor, place.id, "fields");
      const saved = await tasks.find(place.projectId, place.number);
      const [shown] = await present(actor.id, [saved ?? []].flat());
      return shown;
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
