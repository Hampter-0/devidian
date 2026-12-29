import { and, eq, inArray, poll, project, type Database } from "@devidian/db";
import type { InboxDecision } from "@devidian/shared";
import type { ProjectsRepository } from "../projects/projects.repository.js";

export interface DecisionAccess {
  // Which of these decisions this person can see.
  visible: (userId: string, ids: string[]) => Promise<Map<string, InboxDecision>>;
}

export function createDecisionAccess(
  db: Database,
  projects: Pick<ProjectsRepository, "listVisible">,
): DecisionAccess {
  return {
    visible: async (userId, ids) => {
      if (ids.length === 0) {
        return new Map();
      }
      const seen = await projects.listVisible(userId, false);
      const rows = await db
        .select({
          id: poll.id,
          question: poll.question,
          projectKey: project.key,
          projectName: project.name,
        })
        .from(poll)
        .innerJoin(project, eq(project.id, poll.projectId))
        .where(
          and(
            inArray(poll.id, ids),
            inArray(
              project.id,
              seen.map(({ id }) => id),
            ),
          ),
        );
      return new Map(rows.map((row) => [row.id, row]));
    },
  };
}
