import type { ProjectParts, SessionUser } from "@devidian/shared";
import type { ProjectsRepository } from "../projects/projects.repository.js";
import type { ProjectPartsRepository } from "./project-parts.repository.js";

export interface ProjectPartsService {
  // Of every project this person sees that isn't archived.
  all: (actor: Pick<SessionUser, "id">) => Promise<ProjectParts>;
}

export function createProjectPartsService(
  projects: Pick<ProjectsRepository, "listVisible">,
  parts: ProjectPartsRepository,
): ProjectPartsService {
  return {
    all: async (actor) => {
      const visible = await projects.listVisible(actor.id, false);
      const ids = visible.map(({ id }) => id);
      const [labels, people, fields] = await Promise.all([
        parts.labels(ids),
        parts.people(ids),
        parts.fields(ids),
      ]);
      const byId = new Map<string, ProjectParts["projects"][string]>(
        ids.map((id) => [id, { labels: [], peopleIds: [], fields: [] }]),
      );
      for (const { projectId, ...label } of labels) {
        byId.get(projectId)?.labels.push(label);
      }
      for (const { projectId, id } of people) {
        byId.get(projectId)?.peopleIds.push(id);
      }
      for (const { projectId, field } of fields) {
        byId.get(projectId)?.fields.push(field);
      }
      const everyone = new Map(people.map(({ id, name, image }) => [id, { id, name, image }]));
      return {
        people: [...everyone.values()],
        projects: Object.fromEntries(
          visible.flatMap(({ id, key }) => {
            const found = byId.get(id);
            return (found && [[key, found]]) ?? [];
          }),
        ),
      };
    },
  };
}
