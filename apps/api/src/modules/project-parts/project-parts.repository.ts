import {
  asc,
  customField,
  eq,
  inArray,
  label,
  projectField,
  projectMember,
  projectTeam,
  teamMember,
  union,
  user,
  type Database,
} from "@devidian/db";
import type { Field, Label, Person } from "@devidian/shared";
import { fieldColumns, toFields } from "../fields/field-rows.js";

type InProject<T> = T & { projectId: string };

export interface ProjectPartsRepository {
  labels: (projectIds: string[]) => Promise<InProject<Label>[]>;
  // Who can see them, directly or through a team.
  people: (projectIds: string[]) => Promise<InProject<Person>[]>;
  fields: (projectIds: string[]) => Promise<InProject<{ field: Field }>[]>;
}

export function createProjectPartsRepository(db: Database): ProjectPartsRepository {
  return {
    labels: (projectIds) =>
      db
        .select({
          projectId: label.projectId,
          id: label.id,
          name: label.name,
          color: label.color,
        })
        .from(label)
        .where(inArray(label.projectId, projectIds))
        .orderBy(asc(label.name)),
    people: (projectIds) => {
      const direct = db
        .select({ projectId: projectMember.projectId, userId: projectMember.userId })
        .from(projectMember)
        .where(inArray(projectMember.projectId, projectIds));
      const throughTeam = db
        .select({ projectId: projectTeam.projectId, userId: teamMember.userId })
        .from(projectTeam)
        .innerJoin(teamMember, eq(teamMember.teamId, projectTeam.teamId))
        .where(inArray(projectTeam.projectId, projectIds));
      const seat = union(direct, throughTeam).as("seat");
      return db
        .select({ projectId: seat.projectId, id: user.id, name: user.name, image: user.image })
        .from(seat)
        .innerJoin(user, eq(user.id, seat.userId))
        .orderBy(asc(user.name));
    },
    fields: async (projectIds) => {
      const places = await db
        .select({ projectId: projectField.projectId, fieldId: projectField.fieldId })
        .from(projectField)
        .where(inArray(projectField.projectId, projectIds))
        .orderBy(asc(projectField.position));
      const ids = [...new Set(places.map(({ fieldId }) => fieldId))];
      const rows = await db
        .select(fieldColumns)
        .from(customField)
        .where(inArray(customField.id, ids));
      const byId = new Map((await toFields(db, rows)).map((field) => [field.id, field]));
      return places.flatMap(({ projectId, fieldId }) => {
        const field = byId.get(fieldId);
        if (!field) {
          return [];
        }
        return [{ projectId, field }];
      });
    },
  };
}
