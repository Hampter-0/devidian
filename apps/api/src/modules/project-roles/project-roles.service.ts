import type { ProjectPerson, SessionUser } from "@devidian/shared";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { AssigneesRepository } from "../tasks/assignees.repository.js";
import type { ProjectRolesRepository } from "./project-roles.repository.js";

export interface ProjectRolesService extends Pick<
  ProjectRolesRepository,
  "list" | "create" | "update" | "remove"
> {
  // Everyone in the project with what they do there; undefined for a project they can't see.
  people: (actor: SessionUser, key: string) => Promise<ProjectPerson[] | undefined>;
  assign: (
    actor: SessionUser,
    key: string,
    userId: string,
    roleIds: string[],
  ) => Promise<ProjectPerson | undefined>;
}

export function createProjectRolesService(
  roles: ProjectRolesRepository,
  projects: Pick<ProjectsRepository, "findVisible">,
  assignees: AssigneesRepository,
): ProjectRolesService {
  async function people(actor: SessionUser, key: string) {
    const project = await projects.findVisible(actor.id, key.toUpperCase());
    if (!project) {
      return undefined;
    }
    const [all, byPerson] = await Promise.all([
      assignees.list(project.id),
      roles.inProject(project.id),
    ]);
    const list = all.map((person) => ({ ...person, roleIds: byPerson.get(person.id) ?? [] }));
    return { projectId: project.id, list };
  }

  return {
    list: roles.list,
    create: roles.create,
    update: roles.update,
    remove: roles.remove,
    people: async (actor, key) => (await people(actor, key))?.list,
    assign: async (actor, key, userId, roleIds) => {
      const before = await people(actor, key);
      if (!before?.list.some(({ id }) => id === userId)) {
        return undefined;
      }
      await roles.assign(before.projectId, userId, roleIds);
      return (await people(actor, key))?.list.find(({ id }) => id === userId);
    },
  };
}
