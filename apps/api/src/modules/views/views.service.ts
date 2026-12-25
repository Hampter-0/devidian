import type {
  CreateViewInput,
  MyTasks,
  SavedView,
  SessionUser,
  TaskFilter,
  UpdateViewInput,
} from "@devidian/shared";
import type { MyTasksRepository } from "../my-tasks/my-tasks.repository.js";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { TaskPresenter } from "../tasks/task-presenter.js";
import type { TaskReader } from "../tasks/task-reader.js";
import type { ViewRow, ViewsRepository } from "./views.repository.js";

export type ViewResult = SavedView | "not-found" | "forbidden";

export interface ViewsService {
  list: (actor: SessionUser) => Promise<SavedView[]>;
  create: (actor: SessionUser, input: CreateViewInput) => Promise<ViewResult>;
  update: (actor: SessionUser, id: string, input: UpdateViewInput) => Promise<ViewResult>;
  remove: (actor: SessionUser, id: string) => Promise<"ok" | "not-found" | "forbidden">;
  // Of every project the user sees, except archived ones.
  tasks: (actor: SessionUser, filter: TaskFilter) => Promise<MyTasks>;
}

interface ViewsParts {
  views: ViewsRepository;
  projects: Pick<ProjectsRepository, "listVisible">;
  tasks: Pick<TaskReader, "inProjects">;
  personal: Pick<MyTasksRepository, "personalFor">;
  present: TaskPresenter;
}

function mayManage(actor: SessionUser, { createdBy }: ViewRow) {
  return createdBy?.id === actor.id || actor.role === "owner" || actor.role === "admin";
}

export function createViewsService(parts: ViewsParts): ViewsService {
  const { views, projects, tasks, personal, present } = parts;
  const toView = (actor: SessionUser, row: ViewRow) => ({
    ...row,
    canManage: mayManage(actor, row),
  });

  async function managed(actor: SessionUser, id: string) {
    const row = await views.findFor(actor.id, id);
    if (!row) {
      return "not-found";
    }
    if (!mayManage(actor, row)) {
      return "forbidden";
    }
    return row;
  }

  return {
    list: async (actor) => (await views.listFor(actor.id)).map((row) => toView(actor, row)),
    create: async (actor, input) => {
      const made = await views.findFor(actor.id, await views.create(input, actor.id));
      if (!made) {
        return "not-found";
      }
      return toView(actor, made);
    },
    update: async (actor, id, input) => {
      const found = await managed(actor, id);
      if (typeof found === "string") {
        return found;
      }
      await views.update(id, input);
      return toView(actor, { ...found, ...input });
    },
    remove: async (actor, id) => {
      const found = await managed(actor, id);
      if (typeof found === "string") {
        return found;
      }
      await views.remove(id);
      return "ok";
    },
    tasks: async (actor, filter) => {
      const [own, visible] = await Promise.all([
        personal.personalFor(actor.id),
        projects.listVisible(actor.id, false),
      ]);
      const found = await tasks.inProjects(
        visible.map(({ id }) => id),
        filter,
      );
      // Sections differ per project, so here tasks are in none.
      const loose = found.map((task) => ({ ...task, sectionId: null }));
      return { personalKey: own.key, tasks: await present(actor.id, loose) };
    },
  };
}
