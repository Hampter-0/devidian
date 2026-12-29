import {
  endsAfterStart,
  type CompleteSprintInput,
  type CreateSprintInput,
  type SessionUser,
  type Sprint,
  type StartSprintInput,
  type UpdateSprintInput,
} from "@devidian/shared";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { WebhookEvents } from "../webhooks/webhook-events.js";
import type { SprintsRepository } from "./sprints.repository.js";

type Projects = Pick<ProjectsRepository, "findVisible">;

export type SprintResult =
  | Sprint
  | "not-found"
  | "wrong-days"
  | "not-planned"
  | "not-active"
  | "other-active"
  | "wrong-target";

export interface SprintsService {
  list: (actor: SessionUser, key: string) => Promise<Sprint[] | undefined>;
  create: (actor: SessionUser, key: string, input: CreateSprintInput) => Promise<SprintResult>;
  update: (
    actor: SessionUser,
    key: string,
    id: string,
    input: UpdateSprintInput,
  ) => Promise<SprintResult>;
  start: (
    actor: SessionUser,
    key: string,
    id: string,
    input: StartSprintInput,
  ) => Promise<SprintResult>;
  complete: (
    actor: SessionUser,
    key: string,
    id: string,
    input: CompleteSprintInput,
  ) => Promise<SprintResult>;
  remove: (actor: SessionUser, key: string, id: string) => Promise<boolean>;
}

// Sprints, like sections, belong to everyone who can see the project.
export function createSprintsService(
  projects: Projects,
  sprints: SprintsRepository,
  events: Pick<WebhookEvents, "sprint">,
): SprintsService {
  async function projectId(actor: SessionUser, key: string) {
    const found = await projects.findVisible(actor.id, key.toUpperCase());
    return found?.id;
  }

  async function locate(actor: SessionUser, key: string, id: string) {
    const project = await projectId(actor, key);
    const sprint = project && (await sprints.find(project, id));
    if (!sprint) {
      return undefined;
    }
    return { projectId: project, sprint };
  }

  async function complete(actor: SessionUser, projectId: string, id: string, to: Sprint | null) {
    const done = await sprints.complete(id, to, actor.id);
    if (done) {
      await events.sprint(actor, "sprint.completed", projectId, done);
    }
    return done ?? "not-active";
  }

  return {
    list: async (actor, key) => {
      const id = await projectId(actor, key);
      if (!id) {
        return undefined;
      }
      return sprints.list(id);
    },
    create: async (actor, key, input) => {
      const id = await projectId(actor, key);
      if (!id) {
        return "not-found";
      }
      return sprints.create(id, input);
    },
    update: async (actor, key, id, input) => {
      const found = await locate(actor, key, id);
      if (!found) {
        return "not-found";
      }
      const next = { ...found.sprint, ...input };
      // Once it runs it keeps its days.
      const planned = found.sprint.state === "planned";
      if (!endsAfterStart(next) || (!planned && !(next.startDate && next.endDate))) {
        return "wrong-days";
      }
      return (await sprints.update(id, input)) ?? "not-found";
    },
    start: async (actor, key, id, input) => {
      const found = await locate(actor, key, id);
      if (!found) {
        return "not-found";
      }
      if (found.sprint.state !== "planned") {
        return "not-planned";
      }
      const started = await sprints.start(found.projectId, id, input);
      if (!started) {
        return "other-active";
      }
      await events.sprint(actor, "sprint.started", found.projectId, started);
      return started;
    },
    complete: async (actor, key, id, { moveTo }) => {
      const found = await locate(actor, key, id);
      if (!found) {
        return "not-found";
      }
      if (moveTo === null) {
        return complete(actor, found.projectId, id, null);
      }
      const target = await sprints.find(found.projectId, moveTo);
      if (target?.state !== "planned") {
        return "wrong-target";
      }
      return complete(actor, found.projectId, id, target);
    },
    remove: async (actor, key, id) => {
      const project = await projectId(actor, key);
      return project !== undefined && sprints.remove(project, id);
    },
  };
}
