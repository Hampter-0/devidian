import {
  and,
  eq,
  gte,
  inArray,
  isNotNull,
  isNull,
  lte,
  or,
  project,
  projectMember,
  projectTeam,
  sprint,
  sql,
  task,
  teamMember,
  type Database,
} from "@devidian/db";
import type { InboxSprint } from "@devidian/shared";
import { sprintState } from "./sprint-row.js";

export interface EndingSprint {
  sprintId: string;
  userId: string;
  endDate: string;
}

export interface SprintEndsRepository {
  // Active sprints that end between these days, once for everyone in their project.
  ending: (from: string, to: string) => Promise<EndingSprint[]>;
  // Which of these sprints the user can open.
  visible: (userId: string, ids: string[]) => Promise<Map<string, InboxSprint>>;
}

export function createSprintEndsRepository(db: Database): SprintEndsRepository {
  const openTasks = sql<number>`(
    select count(*)::int from ${task}
    where ${task.sprintId} = ${sprint.id} and ${task.completedAt} is null
  )`;

  return {
    ending: async (from, to) => {
      const active = await db
        .select({ sprintId: sprint.id, projectId: sprint.projectId, endDate: sprint.endDate })
        .from(sprint)
        .innerJoin(project, eq(project.id, sprint.projectId))
        .where(
          and(
            isNotNull(sprint.startedAt),
            isNull(sprint.completedAt),
            isNull(project.archivedAt),
            gte(sprint.endDate, from),
            lte(sprint.endDate, to),
          ),
        );
      const projectIds = active.map(({ projectId }) => projectId);
      const [members, throughTeam] = await Promise.all([
        db
          .select({ projectId: projectMember.projectId, userId: projectMember.userId })
          .from(projectMember)
          .where(inArray(projectMember.projectId, projectIds)),
        db
          .select({ projectId: projectTeam.projectId, userId: teamMember.userId })
          .from(projectTeam)
          .innerJoin(teamMember, eq(teamMember.teamId, projectTeam.teamId))
          .where(inArray(projectTeam.projectId, projectIds)),
      ]);
      return active.flatMap(({ sprintId, projectId, endDate }) => {
        const people = [...members, ...throughTeam].filter((one) => one.projectId === projectId);
        const userIds = new Set(people.map(({ userId }) => userId));
        return [...userIds].map((userId) => ({ sprintId, userId, endDate: endDate ?? "" }));
      });
    },
    visible: async (userId, ids) => {
      if (ids.length === 0) {
        return new Map();
      }
      const direct = db
        .select({ id: projectMember.projectId })
        .from(projectMember)
        .where(eq(projectMember.userId, userId));
      const throughTeam = db
        .select({ id: projectTeam.projectId })
        .from(projectTeam)
        .innerJoin(teamMember, eq(teamMember.teamId, projectTeam.teamId))
        .where(eq(teamMember.userId, userId));
      const rows = await db
        .select({
          id: sprint.id,
          name: sprint.name,
          endDate: sprint.endDate,
          startedAt: sprint.startedAt,
          completedAt: sprint.completedAt,
          projectKey: project.key,
          projectName: project.name,
          openTasks,
        })
        .from(sprint)
        .innerJoin(project, eq(project.id, sprint.projectId))
        .where(
          and(
            inArray(sprint.id, ids),
            or(inArray(project.id, direct), inArray(project.id, throughTeam)),
          ),
        );
      return new Map(
        rows.map(({ startedAt, completedAt, ...row }) => [
          row.id,
          { ...row, state: sprintState({ startedAt, completedAt }) },
        ]),
      );
    },
  };
}
