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
import type { TaskNotices } from "../inbox/task-notices.js";
import type { LabelsRepository } from "../labels/labels.repository.js";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { SectionsRepository } from "../sections/sections.repository.js";
import type { SprintsRepository } from "../sprints/sprints.repository.js";
import type { WebhookEvents } from "../webhooks/webhook-events.js";
import type { AssigneesRepository } from "./assignees.repository.js";
import type { StoriesRepository } from "./stories.repository.js";
import type { TaskAccessRepository } from "./task-access.repository.js";
import type { TaskCopyRepository } from "./task-copy.repository.js";
import type { TaskPresenter } from "./task-presenter.js";
import { createTaskChecks } from "./task-checks.js";
import { nextRound, withDateRules } from "./task-dates.js";
import { changeStories } from "./task-stories.js";
import type { TasksRepository } from "./tasks.repository.js";

export type TaskResult =
  Task | "not-found" | "invalid-section" | "invalid-sprint" | "invalid-parent";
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
  sprints: Pick<SprintsRepository, "isOpen" | "activeId">;
  labels: Pick<LabelsRepository, "allBelongTo">;
  access: TaskAccessRepository;
  copies: TaskCopyRepository;
  stories: Pick<StoriesRepository, "add">;
  present: TaskPresenter;
  notices: Pick<TaskNotices, "changed" | "copied">;
  events: Pick<WebhookEvents, "created" | "updated" | "removing">;
}

// Everyone who can open a task can work on it; undefined means not found.
export function createTasksService(parts: TasksParts): TasksService {
  const { projects, tasks, assignees, sprints, access, copies, stories, present } = parts;
  const { notices, events } = parts;
  const checks = createTaskChecks(parts);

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

  async function sprintFor(id: string, sprintId: CreateTaskInput["sprintId"]) {
    if (sprintId === "current") {
      return sprints.activeId(id);
    }
    return sprintId;
  }

  async function createIn(id: string, input: CreateTaskInput, actor: SessionUser) {
    const sprintId = await sprintFor(id, input.sprintId);
    const created = await tasks.create(id, { ...input, sprintId }, actor.id);
    await events.created(actor, created.id);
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
        return createIn(id, { ...input, sectionId: null, sprintId: undefined }, actor);
      }
      const id = await projectId(actor.id, key);
      if (!id) {
        return "not-found";
      }
      if (!(await checks.inSection(id, input.sectionId))) {
        return "invalid-section";
      }
      if (input.sprintId !== "current" && !(await checks.inSprint(id, input.sprintId))) {
        return "invalid-sprint";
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
      const problem = await checks.problemWith(place, before, input);
      if (problem) {
        return problem;
      }
      const assigneeIds = input.assigneeIds && Array.from(new Set(input.assigneeIds));
      const changes = { ...withDateRules(input, before), assigneeIds };
      // The sprint it was done in is over.
      if (input.completed === false && before.sprint?.state === "completed") {
        changes.sprintId ??= null;
      }
      if (input.parentId) {
        changes.sectionId = null;
        changes.sprintId = null;
      }
      const after = await tasks.update(id, place.number, changes);
      if (!after) {
        return "not-found";
      }
      for (const [kind, text] of changeStories(before, after, input)) {
        await stories.add(after.id, actor.id, kind, text);
      }
      await notices.changed(actor.id, before, after);
      await events.updated(actor, before, after);
      const round = nextRound(before, after, actor.timezone);
      if (!round) {
        return presented(actor, after);
      }
      const next = await copies.repeat(after.id, round, actor.id);
      if (next) {
        await events.created(actor, next);
      }
      return presented(actor, { ...after, repeat: null });
    },
    duplicate: async (actor, taskId, input) => {
      const place = await access.byId(taskId);
      if (!place || !(await access.visible(actor.id, [taskId])).has(taskId)) {
        return undefined;
      }
      const number = await copies.copy(taskId, input, actor.id);
      const made = await tasks.find(place.projectId, number ?? 0);
      if (!made) {
        return undefined;
      }
      await notices.copied(actor.id, made);
      await events.created(actor, made.id);
      return presented(actor, made);
    },
    remove: async (actor, key, number) => {
      const place = await locate(actor, key, number);
      if (!place) {
        return false;
      }
      const announce = await events.removing(actor, place.id);
      const removed = await tasks.remove(place.projectId, place.number);
      if (removed) {
        await announce();
      }
      return removed;
    },
  };
}
