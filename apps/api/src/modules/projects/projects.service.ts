import type {
  CreateProjectInput,
  Project,
  ProjectAccessInput,
  SessionUser,
  UpdateProjectInput,
} from "@devidian/shared";
import type { ProjectTemplatesRepository } from "../project-templates/project-templates.repository.js";
import type { ProjectRow, ProjectsRepository } from "./projects.repository.js";

export type ProjectResult =
  Project | "not-found" | "no-template" | "key-taken" | "no-access-left" | "left";

export interface ProjectsService {
  list: (actor: SessionUser, archived: boolean) => Promise<Project[]>;
  get: (actor: SessionUser, key: string) => Promise<Project | undefined>;
  create: (actor: SessionUser, input: CreateProjectInput) => Promise<ProjectResult>;
  update: (actor: SessionUser, key: string, input: UpdateProjectInput) => Promise<ProjectResult>;
  setAccess: (actor: SessionUser, key: string, input: ProjectAccessInput) => Promise<ProjectResult>;
  setPinned: (actor: SessionUser, key: string, pinned: boolean) => Promise<ProjectResult>;
  remove: (actor: SessionUser, key: string) => Promise<"ok" | "not-found" | "forbidden">;
}

// A project with no teams and one person can only be seen by that person.
function toProject(row: ProjectRow): Project {
  const isPrivate = row.teamIds.length === 0 && row.memberIds.length === 1;
  return { ...row, isPrivate };
}

// Deleting removes everything in the project, so it's limited to its creator and workspace admins.
function canDelete(actor: SessionUser, row: ProjectRow) {
  return row.createdById === actor.id || actor.role === "owner" || actor.role === "admin";
}

export function createProjectsService(
  repository: ProjectsRepository,
  templates: Pick<ProjectTemplatesRepository, "findFor">,
): ProjectsService {
  async function reload(actor: SessionUser, key: string): Promise<ProjectResult> {
    const row = await repository.findVisible(actor.id, key);
    if (!row) {
      return "not-found";
    }
    return toProject(row);
  }

  async function sourceOf(actor: SessionUser, { template, name, key }: CreateProjectInput) {
    const found = template && (await templates.findFor(actor.id, template.id));
    if (!found) {
      return undefined;
    }
    const { content, files } = found;
    const words = { project: name, key, startDate: template.startDate, values: template.values };
    return { content, files, words, actorId: actor.id };
  }

  return {
    list: async (actor, archived) =>
      (await repository.listVisible(actor.id, archived)).map(toProject),

    get: async (actor, key) => {
      const row = await repository.findVisible(actor.id, key);
      if (!row) {
        return undefined;
      }
      return toProject(row);
    },

    create: async (actor, input) => {
      const { memberIds, teamIds, template, ...fields } = input;
      const source = await sourceOf(actor, input);
      if (template && !source) {
        return "no-template";
      }
      if (await repository.keyTaken(fields.key)) {
        return "key-taken";
      }
      const access = { memberIds: [actor.id, ...memberIds], teamIds };
      await repository.create({ ...fields, ...access, createdById: actor.id }, source);
      return reload(actor, fields.key);
    },

    update: async (actor, key, input) => {
      const row = await repository.findVisible(actor.id, key);
      if (!row) {
        return "not-found";
      }
      await repository.update(row.id, input);
      return reload(actor, key);
    },

    setAccess: async (actor, key, access) => {
      const row = await repository.findVisible(actor.id, key);
      if (!row) {
        return "not-found";
      }
      if (access.memberIds.length === 0 && access.teamIds.length === 0) {
        return "no-access-left";
      }
      await repository.setAccess(row.id, access);
      // Removing yourself is allowed; the project then simply leaves your view.
      const after = await reload(actor, key);
      if (after === "not-found") {
        return "left";
      }
      return after;
    },

    setPinned: async (actor, key, pinned) => {
      const row = await repository.findVisible(actor.id, key);
      if (!row) {
        return "not-found";
      }
      await repository.setPinned(row.id, actor.id, pinned);
      return reload(actor, key);
    },

    remove: async (actor, key) => {
      const row = await repository.findVisible(actor.id, key);
      if (!row) {
        return "not-found";
      }
      if (!canDelete(actor, row)) {
        return "forbidden";
      }
      await repository.remove(row.id);
      return "ok";
    },
  };
}
