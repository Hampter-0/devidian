import type { MyTasks, PlaceTaskInput, SessionUser, Task, TaskFilter } from "@devidian/shared";
import type { SectionsRepository } from "../sections/sections.repository.js";
import type { TaskAccessRepository } from "../tasks/task-access.repository.js";
import type { TaskPresenter } from "../tasks/task-presenter.js";
import type { TasksRepository } from "../tasks/tasks.repository.js";
import type { MyTasksRepository, Place } from "./my-tasks.repository.js";

type Tasks = Pick<TasksRepository, "list" | "assignedTo">;
type Sections = Pick<SectionsRepository, "belongsTo">;
type Access = Pick<TaskAccessRepository, "visible">;

export type PlaceResult = "placed" | "not-found" | "invalid-section";

export interface MyTasksService {
  list: (actor: SessionUser, filter: TaskFilter) => Promise<MyTasks>;
  place: (actor: SessionUser, taskId: string, input: PlaceTaskInput) => Promise<PlaceResult>;
}

// A task from another project shows in the user's own sections, at the top until they move it.
function placed(found: Task, place: Place | undefined): Task {
  if (!place) {
    return { ...found, sectionId: null };
  }
  return { ...found, ...place };
}

export function createMyTasksService(
  tasks: Tasks,
  sections: Sections,
  repository: MyTasksRepository,
  access: Access,
  present: TaskPresenter,
): MyTasksService {
  return {
    // Your own tasks, then what is assigned to you elsewhere, except in archived projects.
    list: async (actor, filter) => {
      const personal = await repository.personalFor(actor.id);
      const [own, assigned] = await Promise.all([
        tasks.list(personal.id, filter),
        tasks.assignedTo(actor.id, filter),
      ]);
      const ids = assigned.map((item) => item.id);
      const [visible, places] = await Promise.all([
        access.visible(actor.id, ids),
        repository.places(actor.id, ids),
      ]);
      const others = assigned
        .filter((found) => visible.has(found.id))
        .map((found) => {
          // Under its own task a subtask keeps the order it has there.
          if (found.parentId && visible.has(found.parentId)) {
            return found;
          }
          return placed(found, places.get(found.id));
        });
      return { personalKey: personal.key, tasks: await present(actor.id, [...own, ...others]) };
    },
    place: async (actor, taskId, input) => {
      const personal = await repository.personalFor(actor.id);
      if (!(await access.visible(actor.id, [taskId])).has(taskId)) {
        return "not-found";
      }
      if (input.sectionId && !(await sections.belongsTo(personal.id, input.sectionId))) {
        return "invalid-section";
      }
      await repository.place(actor.id, taskId, input);
      return "placed";
    },
  };
}
