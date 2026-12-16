import type { MyTasks, PlaceTaskInput, SessionUser, Task, TaskFilter } from "@devidian/shared";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { SectionsRepository } from "../sections/sections.repository.js";
import type { TasksRepository } from "../tasks/tasks.repository.js";
import type { MyTasksRepository, Place } from "./my-tasks.repository.js";

type Projects = Pick<ProjectsRepository, "listVisible">;
type Tasks = Pick<TasksRepository, "list" | "assignedTo">;
type Sections = Pick<SectionsRepository, "belongsTo">;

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
  projects: Projects,
  tasks: Tasks,
  sections: Sections,
  repository: MyTasksRepository,
): MyTasksService {
  return {
    // Your own tasks, then what is assigned to you in projects that aren't archived.
    list: async (actor, filter) => {
      const personal = await repository.personalFor(actor.id);
      const visible = await projects.listVisible(actor.id, false);
      const [own, assigned] = await Promise.all([
        tasks.list(personal.id, filter),
        tasks.assignedTo(
          actor.id,
          visible.map((item) => item.id),
          filter,
        ),
      ]);
      const places = await repository.places(
        actor.id,
        assigned.map((item) => item.id),
      );
      const info = new Map(visible.map(({ key, name, color }) => [key, { key, name, color }]));
      return {
        personalKey: personal.key,
        tasks: [
          ...own.map((found) => ({ ...found, project: null })),
          ...assigned.flatMap((found) => {
            const project = info.get(found.projectKey);
            if (!project) {
              return [];
            }
            return [{ ...placed(found, places.get(found.id)), project }];
          }),
        ],
      };
    },
    place: async (actor, taskId, input) => {
      const personal = await repository.personalFor(actor.id);
      const visible = await projects.listVisible(actor.id, false);
      const ids = visible.map((item) => item.id);
      if (!(await repository.inProjects(taskId, ids))) {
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
