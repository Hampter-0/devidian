import type {
  CreateSectionInput,
  Section,
  SessionUser,
  UpdateSectionInput,
} from "@devidian/shared";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { SectionsRepository } from "./sections.repository.js";

type Projects = Pick<ProjectsRepository, "findVisible">;

export interface SectionsService {
  list: (actor: SessionUser, key: string) => Promise<Section[] | undefined>;
  create: (
    actor: SessionUser,
    key: string,
    input: CreateSectionInput,
  ) => Promise<Section | undefined>;
  update: (
    actor: SessionUser,
    key: string,
    id: string,
    input: UpdateSectionInput,
  ) => Promise<Section | undefined>;
  remove: (actor: SessionUser, key: string, id: string) => Promise<boolean>;
}

// Sections, like tasks, belong to everyone who can see the project; undefined means not found.
export function createSectionsService(
  projects: Projects,
  sections: SectionsRepository,
): SectionsService {
  async function projectId(actor: SessionUser, key: string) {
    const found = await projects.findVisible(actor.id, key.toUpperCase());
    return found?.id;
  }

  return {
    list: async (actor, key) => {
      const id = await projectId(actor, key);
      if (!id) {
        return undefined;
      }
      return sections.list(id);
    },
    create: async (actor, key, input) => {
      const id = await projectId(actor, key);
      if (!id) {
        return undefined;
      }
      return sections.create(id, input.name);
    },
    update: async (actor, key, sectionId, input) => {
      const id = await projectId(actor, key);
      if (!id) {
        return undefined;
      }
      return sections.update(id, sectionId, input);
    },
    remove: async (actor, key, sectionId) => {
      const id = await projectId(actor, key);
      if (!id) {
        return false;
      }
      return sections.remove(id, sectionId);
    },
  };
}
