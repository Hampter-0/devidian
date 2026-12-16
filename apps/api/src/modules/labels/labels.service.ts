import type { CreateLabelInput, Label, SessionUser, UpdateLabelInput } from "@devidian/shared";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { LabelsRepository } from "./labels.repository.js";

type Projects = Pick<ProjectsRepository, "findVisible">;

export type LabelResult = Label | "duplicate" | undefined;

export interface LabelsService {
  list: (actor: SessionUser, key: string) => Promise<Label[] | undefined>;
  create: (actor: SessionUser, key: string, input: CreateLabelInput) => Promise<LabelResult>;
  update: (
    actor: SessionUser,
    key: string,
    id: string,
    input: UpdateLabelInput,
  ) => Promise<LabelResult>;
  remove: (actor: SessionUser, key: string, id: string) => Promise<boolean>;
}

// Labels belong to everyone who can see the project; undefined means not found.
export function createLabelsService(projects: Projects, labels: LabelsRepository): LabelsService {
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
      return labels.list(id);
    },
    create: async (actor, key, input) => {
      const id = await projectId(actor, key);
      if (!id) {
        return undefined;
      }
      return labels.create(id, input);
    },
    update: async (actor, key, labelId, input) => {
      const id = await projectId(actor, key);
      if (!id) {
        return undefined;
      }
      return labels.update(id, labelId, input);
    },
    remove: async (actor, key, labelId) => {
      const id = await projectId(actor, key);
      if (!id) {
        return false;
      }
      return labels.remove(id, labelId);
    },
  };
}
