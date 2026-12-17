import type { createFieldSchema, Field, SessionUser, updateFieldSchema } from "@devidian/shared";
import type { z } from "zod";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import { normalizeConfig } from "./field-config.js";
import type { FieldsRepository } from "./fields.repository.js";

type Projects = Pick<ProjectsRepository, "findVisible">;
type CreateField = z.output<typeof createFieldSchema>;
type UpdateField = z.output<typeof updateFieldSchema>;

// Undefined means not found; an error says what's wrong with the input.
export type FieldResult = Field | { error: string } | undefined;

export interface FieldsService {
  list: (actor: SessionUser, key: string) => Promise<Field[] | undefined>;
  create: (actor: SessionUser, key: string, input: CreateField) => Promise<FieldResult>;
  // Adds a library field, or one of another project the person can see.
  add: (actor: SessionUser, key: string, fieldId: string) => Promise<FieldResult>;
  remove: (actor: SessionUser, key: string, fieldId: string) => Promise<boolean>;
  update: (actor: SessionUser, fieldId: string, changes: UpdateField) => Promise<FieldResult>;
  library: (query: string) => Promise<Field[]>;
}

const SELECT_TYPES: readonly string[] = ["single_select", "multi_select"];

function optionsFor(type: string, options: CreateField["options"]) {
  if (!SELECT_TYPES.includes(type)) {
    return [];
  }
  return options;
}

export function createFieldsService(projects: Projects, fields: FieldsRepository): FieldsService {
  async function projectId(actor: SessionUser, key: string) {
    const found = await projects.findVisible(actor.id, key.toUpperCase());
    return found?.id;
  }

  async function visibleField(actor: SessionUser, fieldId: string) {
    const field = await fields.find(fieldId);
    if (!field || field.inLibrary) {
      return field;
    }
    for (const key of await fields.projectKeys(fieldId)) {
      if (await projects.findVisible(actor.id, key)) {
        return field;
      }
    }
    return undefined;
  }

  return {
    list: async (actor, key) => {
      const id = await projectId(actor, key);
      if (!id) {
        return undefined;
      }
      return fields.forProject(id);
    },
    create: async (actor, key, { options, ...input }) => {
      const id = await projectId(actor, key);
      if (!id) {
        return undefined;
      }
      const projectFields = await fields.forProject(id);
      const config = normalizeConfig(input.type, input.config, { projectFields });
      if (typeof config === "string") {
        return { error: config };
      }
      if (SELECT_TYPES.includes(input.type) && options.length === 0) {
        return { error: "Add at least one option" };
      }
      const newField = { ...input, config, options: optionsFor(input.type, options) };
      return fields.create(id, newField, actor.id);
    },
    add: async (actor, key, fieldId) => {
      const id = await projectId(actor, key);
      const field = await visibleField(actor, fieldId);
      if (!id || !field) {
        return undefined;
      }
      await fields.link(id, fieldId);
      return field;
    },
    remove: async (actor, key, fieldId) => {
      const id = await projectId(actor, key);
      if (!id) {
        return false;
      }
      return fields.unlink(id, fieldId);
    },
    update: async (actor, fieldId, { options, config, ...changes }) => {
      const field = await visibleField(actor, fieldId);
      if (!field) {
        return undefined;
      }
      const context = { projectFields: await fields.neighbours(fieldId), selfId: fieldId };
      const normalized = normalizeConfig(field.type, config ?? field.config, context);
      if (typeof normalized === "string") {
        return { error: normalized };
      }
      if (SELECT_TYPES.includes(field.type) && options?.length === 0) {
        return { error: "Add at least one option" };
      }
      const kept = options && optionsFor(field.type, options);
      return fields.update(fieldId, { ...changes, config: normalized, options: kept });
    },
    library: (query) => fields.library(query),
  };
}
