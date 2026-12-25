import {
  canvasTexts,
  variablesIn,
  type CreateTemplateInput,
  type ProjectTemplate,
  type RefreshTemplateInput,
  type SessionUser,
  type UpdateTemplateInput,
} from "@devidian/shared";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { ProjectTemplatesRepository, TemplateRow } from "./project-templates.repository.js";
import type { TemplateContent } from "./template-content.js";

export type TemplateResult = ProjectTemplate | "not-found" | "forbidden" | "no-project";

export interface ProjectTemplatesService {
  list: (actor: SessionUser) => Promise<ProjectTemplate[]>;
  create: (actor: SessionUser, input: CreateTemplateInput) => Promise<TemplateResult>;
  update: (actor: SessionUser, id: string, input: UpdateTemplateInput) => Promise<TemplateResult>;
  // Replaces what is in it with what a project has now.
  refresh: (actor: SessionUser, id: string, input: RefreshTemplateInput) => Promise<TemplateResult>;
  remove: (actor: SessionUser, id: string) => Promise<"ok" | "not-found" | "forbidden">;
  cleanUp: () => Promise<void>;
}

function mayManage(actor: SessionUser, { createdBy }: TemplateRow) {
  return createdBy?.id === actor.id || actor.role === "owner" || actor.role === "admin";
}

function textsOf({ tasks, folders, notes, meetings }: TemplateContent) {
  return [
    ...tasks.flatMap(({ title, description }) => [title, description]),
    ...folders.map(({ name }) => name),
    ...meetings.flatMap(({ title, description, location }) => [title, description, location]),
    ...notes.flatMap(({ title, content, properties, canvas }) => [
      title,
      content,
      ...((canvas && canvasTexts(canvas)) ?? []),
      ...properties
        .filter(({ type }) => type === "text" || type === "list")
        .flatMap(({ value }) => [value].flat().map(String)),
    ]),
  ];
}

function toTemplate(actor: SessionUser, row: TemplateRow): ProjectTemplate {
  const { id, name, description, shared, createdBy, content, files } = row;
  return {
    id,
    name,
    description,
    shared,
    createdBy,
    color: content.color,
    parts: content.parts,
    counts: {
      sections: content.sections.length,
      labels: content.labels.length,
      fields: content.fields.length,
      tasks: content.tasks.length,
      notes: content.notes.length,
      files: files.length,
      meetings: content.meetings.length,
    },
    variables: variablesIn(textsOf(content)),
    updatedAt: row.updatedAt.toISOString(),
    canManage: mayManage(actor, row),
  };
}

export function createProjectTemplatesService(
  templates: ProjectTemplatesRepository,
  projects: Pick<ProjectsRepository, "findVisible">,
): ProjectTemplatesService {
  async function managed(actor: SessionUser, id: string) {
    const row = await templates.findFor(actor.id, id);
    if (!row) {
      return "not-found";
    }
    if (!mayManage(actor, row)) {
      return "forbidden";
    }
    return row;
  }

  async function reload(actor: SessionUser, id: string): Promise<TemplateResult> {
    const row = await templates.findFor(actor.id, id);
    if (!row) {
      return "not-found";
    }
    return toTemplate(actor, row);
  }

  return {
    list: async (actor) => (await templates.listFor(actor.id)).map((row) => toTemplate(actor, row)),
    create: async (actor, { projectKey, parts, ...details }) => {
      const project = await projects.findVisible(actor.id, projectKey);
      if (!project) {
        return "no-project";
      }
      const input = { ...details, createdById: actor.id };
      return reload(actor, await templates.create(input, project.id, parts));
    },
    update: async (actor, id, input) => {
      const found = await managed(actor, id);
      if (typeof found === "string") {
        return found;
      }
      await templates.update(id, input);
      // An admin can take one from everyone, after which only its maker still sees it.
      const after = await templates.findFor(actor.id, id);
      return toTemplate(actor, after ?? { ...found, ...input });
    },
    refresh: async (actor, id, { projectKey, parts }) => {
      const found = await managed(actor, id);
      if (typeof found === "string") {
        return found;
      }
      const project = await projects.findVisible(actor.id, projectKey);
      if (!project) {
        return "no-project";
      }
      await templates.refresh(id, project.id, parts);
      return reload(actor, id);
    },
    remove: async (actor, id) => {
      const found = await managed(actor, id);
      if (typeof found === "string") {
        return found;
      }
      await templates.remove(id);
      return "ok";
    },
    cleanUp: () => templates.removeOrphans(),
  };
}
