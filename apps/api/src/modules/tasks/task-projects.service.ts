import type { PlaceTaskInput, SessionUser } from "@devidian/shared";
import type { MyTasksRepository } from "../my-tasks/my-tasks.repository.js";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { SectionsRepository } from "../sections/sections.repository.js";
import type { WebhookEvents } from "../webhooks/webhook-events.js";
import type { StoriesRepository } from "./stories.repository.js";
import type { TaskAccessRepository } from "./task-access.repository.js";
import type { TaskSocialRepository } from "./task-social.repository.js";
import type { TaskProjectsRepository } from "./task-projects.repository.js";

export type TaskProjectResult = "ok" | "not-found" | "subtask" | "invalid-section";

export interface TaskProjectsService {
  // Adds the task to a project, or moves it within one it is already in.
  put: (
    actor: SessionUser,
    taskId: string,
    key: string,
    place: Partial<PlaceTaskInput>,
  ) => Promise<TaskProjectResult>;
  // Out of its last project it becomes a task of your own that only you see.
  remove: (actor: SessionUser, taskId: string, key: string) => Promise<TaskProjectResult>;
}

export interface TaskProjectsParts {
  projects: Pick<ProjectsRepository, "findVisible">;
  sections: Pick<SectionsRepository, "belongsTo">;
  access: TaskAccessRepository;
  myTasks: Pick<MyTasksRepository, "personalFor" | "places" | "place" | "forget">;
  taskProjects: TaskProjectsRepository;
  stories: Pick<StoriesRepository, "add">;
  events: Pick<WebhookEvents, "touched">;
  collaborators: Pick<TaskSocialRepository["collaborators"], "add">;
}

export function createTaskProjectsService(parts: TaskProjectsParts): TaskProjectsService {
  const { projects, sections, access, myTasks, taskProjects, stories, collaborators } = parts;
  const { events } = parts;

  async function locate(actor: SessionUser, taskId: string, key: string) {
    const [found, project] = await Promise.all([
      access.byId(taskId),
      projects.findVisible(actor.id, key),
    ]);
    if (!found || !project || !(await access.visible(actor.id, [taskId])).has(taskId)) {
      return undefined;
    }
    return { found, project };
  }

  // A task of your own keeps its place in your My tasks and you as assignee. Someone else's stays
  // open to them as a collaborator.
  async function leavePersonal(actor: SessionUser, taskId: string, ownerId: string) {
    if (ownerId !== actor.id) {
      await collaborators.add(taskId, ownerId);
      return;
    }
    const place = await taskProjects.placeOf(taskId);
    await taskProjects.assign(taskId, actor.id);
    if (place) {
      await myTasks.place(actor.id, taskId, place);
    }
  }

  async function toPersonal(actor: SessionUser, taskId: string, personalId: string) {
    const place = (await myTasks.places(actor.id, [taskId])).get(taskId);
    await taskProjects.rehome(taskId, personalId, place);
    await myTasks.forget(actor.id, taskId);
  }

  return {
    put: async (actor, taskId, key, place) => {
      const at = await locate(actor, taskId, key);
      if (!at || at.project.archived) {
        return "not-found";
      }
      if (at.found.parentId) {
        return "subtask";
      }
      const { id, name } = at.project;
      if (place.sectionId && !(await sections.belongsTo(id, place.sectionId))) {
        return "invalid-section";
      }
      if (at.found.projectId === id) {
        await taskProjects.place(taskId, place);
        return "ok";
      }
      if (await access.ownerOf(id)) {
        return "not-found";
      }
      const isNew = !(await access.projectIds(taskId)).includes(id);
      const ownerId = await access.ownerOf(at.found.projectId);
      if (ownerId) {
        await leavePersonal(actor, taskId, ownerId);
        await taskProjects.rehome(taskId, id);
        if (place.sectionId !== undefined || place.position !== undefined) {
          await taskProjects.place(taskId, place);
        }
      }
      if (!ownerId) {
        await taskProjects.link(taskId, id, place);
      }
      if (isNew) {
        await stories.add(taskId, actor.id, "project_added", name);
        await events.touched(actor, taskId, "projects");
      }
      return "ok";
    },
    remove: async (actor, taskId, key) => {
      const at = await locate(actor, taskId, key);
      if (!at || !(await access.projectIds(taskId)).includes(at.project.id)) {
        return "not-found";
      }
      if (at.found.parentId) {
        return "subtask";
      }
      const personal = await myTasks.personalFor(actor.id);
      if (at.project.id === personal.id) {
        return "not-found";
      }
      const [next] = await taskProjects.links(taskId);
      if (at.found.projectId !== at.project.id) {
        await taskProjects.unlink(taskId, at.project.id);
      } else if (next) {
        const { projectId, ...place } = next;
        await taskProjects.rehome(taskId, projectId, place);
      } else {
        await toPersonal(actor, taskId, personal.id);
      }
      await stories.add(taskId, actor.id, "project_removed", at.project.name);
      await events.touched(actor, taskId, "projects");
      return "ok";
    },
  };
}
