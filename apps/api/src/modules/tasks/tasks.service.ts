import type {
  CreateTaskInput,
  SessionUser,
  Task,
  TaskFilter,
  UpdateTaskInput,
} from "@devidian/shared";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { TasksRepository } from "./tasks.repository.js";

type Projects = Pick<ProjectsRepository, "findVisible">;

export interface TasksService {
  list: (actor: SessionUser, key: string, filter: TaskFilter) => Promise<Task[] | undefined>;
  create: (actor: SessionUser, key: string, input: CreateTaskInput) => Promise<Task | undefined>;
  update: (
    actor: SessionUser,
    key: string,
    number: number,
    input: UpdateTaskInput,
  ) => Promise<Task | undefined>;
  remove: (actor: SessionUser, key: string, number: number) => Promise<boolean>;
}

// Everyone who can see a project can work on its tasks; undefined means not found.
export function createTasksService(projects: Projects, tasks: TasksRepository): TasksService {
  async function projectId(actor: SessionUser, key: string) {
    const found = await projects.findVisible(actor.id, key.toUpperCase());
    return found?.id;
  }

  return {
    list: async (actor, key, filter) => {
      const id = await projectId(actor, key);
      if (!id) {
        return undefined;
      }
      return tasks.list(id, filter);
    },
    create: async (actor, key, input) => {
      const id = await projectId(actor, key);
      if (!id) {
        return undefined;
      }
      return tasks.create(id, input.title, actor.id);
    },
    update: async (actor, key, number, input) => {
      const id = await projectId(actor, key);
      if (!id) {
        return undefined;
      }
      return tasks.update(id, number, input);
    },
    remove: async (actor, key, number) => {
      const id = await projectId(actor, key);
      if (!id) {
        return false;
      }
      return tasks.remove(id, number);
    },
  };
}
