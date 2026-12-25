import { TASK_FILE, type SessionUser, type TaskImport } from "@devidian/shared";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import { planImport } from "./plan-import.js";
import type { TaskFileRepository } from "./task-file.repository.js";

type ImportResult =
  { status: "ok"; result: TaskImport } | { status: "invalid"; message: string } | undefined;

export interface TaskFileService {
  // Undefined for a project this person can't see, as with the import.
  export: (actor: SessionUser, key: string) => Promise<{ name: string; file: object } | undefined>;
  import: (
    actor: SessionUser,
    key: string,
    input: { file?: unknown; dryRun: boolean },
  ) => Promise<ImportResult>;
}

export function createTaskFileService(
  projects: Pick<ProjectsRepository, "findVisible">,
  repository: TaskFileRepository,
): TaskFileService {
  return {
    export: async (actor, key) => {
      const project = await projects.findVisible(actor.id, key);
      if (!project) {
        return undefined;
      }
      const [{ sections }, tasks] = await Promise.all([
        repository.known(project.id),
        repository.tasks(project.id),
      ]);
      const names = sections.map(({ name }) => name);
      const file = { format: TASK_FILE, version: 1, sections: names, tasks };
      return { name: `${project.name}.json`, file };
    },
    import: async (actor, key, { file, dryRun }) => {
      const project = await projects.findVisible(actor.id, key);
      if (!project) {
        return undefined;
      }
      const plan = planImport(file, await repository.known(project.id));
      if (typeof plan === "string") {
        return { status: "invalid", message: plan };
      }
      if (!dryRun) {
        await repository.add(project.id, plan, actor.id);
      }
      const { planned: _planned, ...result } = plan;
      return { status: "ok", result };
    },
  };
}
