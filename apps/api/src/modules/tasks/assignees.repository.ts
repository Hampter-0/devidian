import {
  asc,
  eq,
  inArray,
  or,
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

// Everyone who can see the project, directly or through a team, can be given its tasks.
export function createAssigneesRepository(db: Database): AssigneesRepository {
  return {
    list: (projectId) => {
      const direct = db
        .select({ id: projectMember.userId })
        .from(projectMember)
        .where(eq(projectMember.projectId, projectId));
      const throughTeam = db
        .select({ id: teamMember.userId })
        .from(teamMember)
        .innerJoin(projectTeam, eq(projectTeam.teamId, teamMember.teamId))
        .where(eq(projectTeam.projectId, projectId));
      return db
        .select({ id: user.id, name: user.name, image: user.image })
        .from(user)
        .where(or(inArray(user.id, direct), inArray(user.id, throughTeam)))
        .orderBy(asc(user.name));
    },
  };
}
