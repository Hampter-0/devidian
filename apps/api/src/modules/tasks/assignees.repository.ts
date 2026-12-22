import {
  and,
  asc,
  eq,
  inArray,
  isNotNull,
  ne,
  or,
  project,
  projectMember,
  projectTeam,
  teamMember,
  user,
  type Database,
} from "@devidian/db";
import type { Person } from "@devidian/shared";

export interface AssigneesRepository {
  list: (projectId: string) => Promise<Person[]>;
}

// Everyone who can see the project, directly or through a team, can be given its tasks. A task
// without a project can go to anyone in the workspace.
export function createAssigneesRepository(db: Database): AssigneesRepository {
  return {
    list: async (projectId) => {
      const [personal] = await db
        .select({ id: project.id })
        .from(project)
        .where(and(eq(project.id, projectId), isNotNull(project.ownerId)));
      const direct = db
        .select({ id: projectMember.userId })
        .from(projectMember)
        .where(eq(projectMember.projectId, projectId));
      const throughTeam = db
        .select({ id: teamMember.userId })
        .from(teamMember)
        .innerJoin(projectTeam, eq(projectTeam.teamId, teamMember.teamId))
        .where(eq(projectTeam.projectId, projectId));
      const who = () => {
        if (personal) {
          return ne(user.role, "guest");
        }
        return or(inArray(user.id, direct), inArray(user.id, throughTeam));
      };
      return db
        .select({ id: user.id, name: user.name, image: user.image })
        .from(user)
        .where(who())
        .orderBy(asc(user.name));
    },
  };
}
