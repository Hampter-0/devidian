import type {
  CreateTaskInput,
  Person,
  SessionUser,
  Task,
  TaskFilter,
  UpdateTaskInput,
} from "@devidian/shared";
import type { LabelsRepository } from "../labels/labels.repository.js";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { SectionsRepository } from "../sections/sections.repository.js";
import type { AssigneesRepository } from "./assignees.repository.js";
import type { TasksRepository } from "./tasks.repository.js";

type Projects = Pick<ProjectsRepository, "findVisible">;
type Sections = Pick<SectionsRepository, "belongsTo">;
type Labels = Pick<LabelsRepository, "allBelongTo">;

export type TaskResult = Task | "not-found" | "invalid-section" | "invalid-parent";
export type UpdateTaskResult = TaskResult | "invalid-assignee" | "invalid-label";

export interface TasksService {
  assignees: (actor: SessionUser, key: string) => Promise<Person[] | undefined>;
  list: (actor: SessionUser, key: string, filter: TaskFilter) => Promise<Task[] | undefined>;
  create: (actor: SessionUser, key: string, input: CreateTaskInput) => Promise<TaskResult>;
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
  sections: Sections,
  labels: Labels,
): TasksService {
  async function projectId(userId: string, key: string) {
    const found = await projects.findVisible(userId, key.toUpperCase());
    return found?.id;
  }

  // Everyone assigned has to be able to see the project.
  async function canBeAssigned(assigneeIds: string[] | undefined, key: string) {
    const visible = await Promise.all(
      (assigneeIds ?? []).map(async (id) => (await projectId(id, key)) !== undefined),
    );
    return visible.every(Boolean);
  }

  // No section is always fine; otherwise it has to be one of this project's.
  async function inSection(projectIdValue: string, sectionId: string | null | undefined) {
    if (!sectionId) {
      return true;
    }
    return sections.belongsTo(projectIdValue, sectionId);
  }

  // A subtask lives in its parent's panel, not in a section.
  async function createSubtask(id: string, input: CreateTaskInput, actor: SessionUser) {
    if (!input.parentId || !(await tasks.parentFor(id, input.parentId))) {
      return "invalid-parent";
    }
    return tasks.create(id, { ...input, sectionId: null }, actor.id);
  }

  async function canMoveUnder(id: string, number: number, parentId: string) {
    const [parent, nestable] = await Promise.all([
      tasks.parentFor(id, parentId),
      tasks.canNest(id, number, parentId),
    ]);
    return parent && nestable;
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
        return "not-found";
      }
      if (input.parentId) {
        return createSubtask(id, input, actor);
      }
      if (!(await inSection(id, input.sectionId))) {
        return "invalid-section";
      }
      return tasks.create(id, input, actor.id);
    },
    update: async (actor, key, number, input) => {
      const id = await projectId(actor.id, key);
      if (!id) {
        return "not-found";
      }
      if (!(await inSection(id, input.sectionId))) {
        return "invalid-section";
      }
      if (!(await canBeAssigned(input.assigneeIds, key))) {
        return "invalid-assignee";
      }
      if (!(await labels.allBelongTo(id, input.labelIds ?? []))) {
        return "invalid-label";
      }
      if (input.parentId && !(await canMoveUnder(id, number, input.parentId))) {
        return "invalid-parent";
      }
      const assigneeIds = input.assigneeIds && Array.from(new Set(input.assigneeIds));
      const changes = { ...input, assigneeIds };
      // A subtask lives in its parent's panel, not in a section.
      if (input.parentId) {
        changes.sectionId = null;
      }
      return (await tasks.update(id, number, changes)) ?? "not-found";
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
