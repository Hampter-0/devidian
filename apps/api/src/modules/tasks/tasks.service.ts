import type {
  CreateTaskInput,
  Person,
  SessionUser,
  Task,
  TaskFilter,
  UpdateTaskInput,
} from "@devidian/shared";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { AssigneesRepository } from "./assignees.repository.js";
import type { TasksRepository } from "./tasks.repository.js";

type Projects = Pick<ProjectsRepository, "findVisible">;

export type UpdateTaskResult = Task | "not-found" | "invalid-assignee";

export interface TasksService {
  assignees: (actor: SessionUser, key: string) => Promise<Person[] | undefined>;
  list: (actor: SessionUser, key: string, filter: TaskFilter) => Promise<Task[] | undefined>;
  create: (actor: SessionUser, key: string, input: CreateTaskInput) => Promise<Task | undefined>;
  update: (
    actor: SessionUser,
    key: string,
    number: number,
    input: UpdateTaskInput,
  ) => Promise<UpdateTaskResult>;
  remove: (actor: SessionUser, key: string, number: number) => Promise<boolean>;
}

// Everyone who can see a project can work on its tasks; undefined means not found.
export function createTasksService(
  projects: Projects,
  tasks: TasksRepository,
  assignees: AssigneesRepository,
): TasksService {
  async function projectId(userId: string, key: string) {
    const found = await projects.findVisible(userId, key.toUpperCase());
    return found?.id;
  }

  // Unassigning is always fine; a new assignee has to be able to see the project.
  async function canBeAssigned(assigneeId: string | null | undefined, key: string) {
    if (!assigneeId) {
      return true;
    }
    return (await projectId(assigneeId, key)) !== undefined;
  }

  return {
    assignees: async (actor, key) => {
      const id = await projectId(actor.id, key);
      if (!id) {
        return undefined;
      }
      return assignees.list(id);
    },
    list: async (actor, key, filter) => {
      const id = await projectId(actor.id, key);
      if (!id) {
        return undefined;
      }
      return tasks.list(id, filter);
    },
    create: async (actor, key, input) => {
      const id = await projectId(actor.id, key);
      if (!id) {
        return undefined;
      }
      return tasks.create(id, input.title, actor.id);
    },
    update: async (actor, key, number, input) => {
      const id = await projectId(actor.id, key);
      if (!id) {
        return "not-found";
      }
      if (!(await canBeAssigned(input.assigneeId, key))) {
        return "invalid-assignee";
      }
      return (await tasks.update(id, number, input)) ?? "not-found";
    },
    remove: async (actor, key, number) => {
      const id = await projectId(actor.id, key);
      if (!id) {
        return false;
      }
      return tasks.remove(id, number);
    },
  };
}
