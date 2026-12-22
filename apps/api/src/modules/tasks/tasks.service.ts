import type {
  CreateTaskInput,
  DuplicateTaskInput,
  Person,
  SessionUser,
  Task,
  TaskFilter,
  TaskPage,
  UpdateTaskInput,
} from "@devidian/shared";
import type { LabelsRepository } from "../labels/labels.repository.js";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { SectionsRepository } from "../sections/sections.repository.js";
import type { AssigneesRepository } from "./assignees.repository.js";
import type { StoriesRepository } from "./stories.repository.js";
import type { TaskAccessRepository } from "./task-access.repository.js";
import type { TaskCopyRepository } from "./task-copy.repository.js";
import type { TaskPresenter } from "./task-presenter.js";
import { nextRound, withDateRules } from "./task-dates.js";
import { changeStories } from "./task-stories.js";
import type { TasksRepository } from "./tasks.repository.js";

export type TaskResult = Task | "not-found" | "invalid-section" | "invalid-parent";
export type UpdateTaskResult = TaskResult | "invalid-assignee" | "invalid-label";

export interface TasksService {
  assignees: (actor: SessionUser, key: string) => Promise<Person[] | undefined>;
  list: (actor: SessionUser, key: string, filter: TaskFilter) => Promise<Task[] | undefined>;
  get: (actor: SessionUser, key: string, number: number) => Promise<TaskPage | undefined>;
  create: (actor: SessionUser, key: string, input: CreateTaskInput) => Promise<TaskResult>;
  update: (
    actor: SessionUser,
    key: string,
    number: number,
    input: UpdateTaskInput,
  ) => Promise<UpdateTaskResult>;
  duplicate: (
    actor: SessionUser,
    taskId: string,
    input: DuplicateTaskInput,
  ) => Promise<Task | undefined>;
  remove: (actor: SessionUser, key: string, number: number) => Promise<boolean>;
}

export interface TasksParts {
  projects: Pick<ProjectsRepository, "findVisible">;
  tasks: TasksRepository;
  assignees: AssigneesRepository;
  sections: Pick<SectionsRepository, "belongsTo">;
  labels: Pick<LabelsRepository, "allBelongTo">;
  access: TaskAccessRepository;
  copies: TaskCopyRepository;
  stories: Pick<StoriesRepository, "add">;
  present: TaskPresenter;
}

// Everyone who can open a task can work on it; undefined means not found.
export function createTasksService(parts: TasksParts): TasksService {
  const { projects, tasks, assignees, sections, labels, access, copies, stories, present } = parts;

  async function projectId(userId: string, key: string) {
    const found = await projects.findVisible(userId, key.toUpperCase());
    return found?.id;
  }

  // Through one of its projects, or because it was shared or made public.
  async function locate(actor: SessionUser, key: string, number: number) {
    const place = await access.byRef(key, number);
    if (!place || !(await access.visible(actor.id, [place.id])).has(place.id)) {
      return undefined;
    }
    return place;
  }

  async function presented(actor: SessionUser, task: Task) {
    const [shown = task] = await present(actor.id, [task]);
    return shown;
  }

  // New people have to be able to see one of the task's projects; the ones it has may stay.
  async function canBeAssigned(assigneeIds: string[] | undefined, before: Task) {
    const current = before.assignees.map((person) => person.id);
    const added = (assigneeIds ?? []).filter((id) => !current.includes(id));
    if (added.length === 0) {
      return true;
    }
    const lists = await Promise.all((await access.projectIds(before.id)).map(assignees.list));
    const allowed = new Set(lists.flat().map((person) => person.id));
    return added.every((id) => allowed.has(id));
  }

  // No section is always fine; otherwise it has to be one of this project's.
  async function inSection(projectIdValue: string, sectionId: string | null | undefined) {
    if (!sectionId) {
      return true;
    }
    return sections.belongsTo(projectIdValue, sectionId);
  }

  async function canMoveUnder(id: string, number: number, parentId: string) {
    const [parent, nestable] = await Promise.all([
      tasks.parentFor(id, parentId),
      tasks.canNest(id, number, parentId),
    ]);
    return parent && nestable;
  }

  async function createIn(id: string, input: CreateTaskInput, actor: SessionUser) {
    const created = await tasks.create(id, input, actor.id);
    return presented(actor, created);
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
      return present(actor.id, await tasks.list(id, filter));
    },
    get: async (actor, key, number) => {
      const place = await locate(actor, key, number);
      const found = place && (await tasks.find(place.projectId, place.number));
      if (!found) {
        return undefined;
      }
      const subtasks = await tasks.subtasks(found.id);
      return {
        task: await presented(actor, found),
        subtasks: await present(actor.id, subtasks),
      };
    },
    create: async (actor, key, input) => {
      if (input.parentId) {
        // A subtask lives in its parent's panel and project, not in a section.
        const parent = await access.byId(input.parentId);
        const visible = await access.visible(actor.id, [input.parentId]);
        const id = parent?.projectId;
        if (!id || !visible.has(input.parentId) || !(await tasks.parentFor(id, input.parentId))) {
          return "invalid-parent";
        }
        return createIn(id, { ...input, sectionId: null }, actor);
      }
      const id = await projectId(actor.id, key);
      if (!id) {
        return "not-found";
      }
      if (!(await inSection(id, input.sectionId))) {
        return "invalid-section";
      }
      return createIn(id, input, actor);
    },
    update: async (actor, key, number, input) => {
      const place = await locate(actor, key, number);
      const before = place && (await tasks.find(place.projectId, place.number));
      if (!before) {
        return "not-found";
      }
      const id = place.projectId;
      if (!(await inSection(id, input.sectionId))) {
        return "invalid-section";
      }
      if (!(await canBeAssigned(input.assigneeIds, before))) {
        return "invalid-assignee";
      }
      if (!(await labels.allBelongTo(id, input.labelIds ?? []))) {
        return "invalid-label";
      }
      if (input.parentId && !(await canMoveUnder(id, place.number, input.parentId))) {
        return "invalid-parent";
      }
      const assigneeIds = input.assigneeIds && Array.from(new Set(input.assigneeIds));
      const changes = { ...withDateRules(input, before), assigneeIds };
      if (input.parentId) {
        changes.sectionId = null;
      }
      const after = await tasks.update(id, place.number, changes);
      if (!after) {
        return "not-found";
      }
      for (const [kind, text] of changeStories(before, after, input)) {
        await stories.add(after.id, actor.id, kind, text);
      }
      const round = nextRound(before, after, actor.timezone);
      if (!round) {
        return presented(actor, after);
      }
      await copies.repeat(after.id, round, actor.id);
      return presented(actor, { ...after, repeat: null });
    },
    duplicate: async (actor, taskId, input) => {
      const place = await access.byId(taskId);
      if (!place || !(await access.visible(actor.id, [taskId])).has(taskId)) {
        return undefined;
      }
      const number = await copies.copy(taskId, input, actor.id);
      const made = await tasks.find(place.projectId, number ?? 0);
      return made && presented(actor, made);
    },
    remove: async (actor, key, number) => {
      const place = await locate(actor, key, number);
      if (!place) {
        return false;
      }
      return tasks.remove(place.projectId, place.number);
    },
  };
}
