import {
  and,
  asc,
  eq,
  inArray,
  projectRole,
  projectRolePerson,
  sql,
  type Database,
} from "@devidian/db";
import type { ProjectRole, SaveProjectRoleInput, UpdateProjectRoleInput } from "@devidian/shared";

export interface ProjectRolesRepository {
  list: () => Promise<ProjectRole[]>;
  create: (input: SaveProjectRoleInput) => Promise<ProjectRole | "duplicate">;
  update: (
    id: string,
    changes: UpdateProjectRoleInput,
  ) => Promise<ProjectRole | "duplicate" | undefined>;
  remove: (id: string) => Promise<boolean>;
  // Role ids by person.
  inProject: (projectId: string) => Promise<Map<string, string[]>>;
  // Replaces what this person does in the project; ids of roles that are gone are skipped.
  assign: (projectId: string, userId: string, roleIds: string[]) => Promise<void>;
}

const columns = { id: projectRole.id, name: projectRole.name, color: projectRole.color };

export function createProjectRolesRepository(db: Database): ProjectRolesRepository {
  async function nameTaken(name: string, except?: string) {
    const rows = await db
      .select({ id: projectRole.id })
      .from(projectRole)
      .where(eq(sql`lower(${projectRole.name})`, name.toLowerCase()));
    return rows.some(({ id }) => id !== except);
  }

  return {
    list: () =>
      db
        .select(columns)
        .from(projectRole)
        .orderBy(asc(sql`lower(${projectRole.name})`)),
    create: async (input) => {
      if (await nameTaken(input.name)) {
        return "duplicate";
      }
      const [row] = await db.insert(projectRole).values(input).returning(columns);
      if (!row) {
        throw new Error("Could not create the role");
      }
      return row;
    },
    update: async (id, changes) => {
      if (changes.name && (await nameTaken(changes.name, id))) {
        return "duplicate";
      }
      const [row] = await db
        .update(projectRole)
        .set({ ...changes, updatedAt: new Date() })
        .where(eq(projectRole.id, id))
        .returning(columns);
      return row;
    },
    remove: async (id) => {
      const gone = await db.delete(projectRole).where(eq(projectRole.id, id)).returning(columns);
      return gone.length > 0;
    },
    inProject: async (projectId) => {
      const rows = await db
        .select({ userId: projectRolePerson.userId, roleId: projectRolePerson.roleId })
        .from(projectRolePerson)
        .innerJoin(projectRole, eq(projectRole.id, projectRolePerson.roleId))
        .where(eq(projectRolePerson.projectId, projectId))
        .orderBy(asc(sql`lower(${projectRole.name})`));
      const byPerson = new Map<string, string[]>();
      for (const { userId, roleId } of rows) {
        byPerson.set(userId, [...(byPerson.get(userId) ?? []), roleId]);
      }
      return byPerson;
    },
    assign: (projectId, userId, roleIds) =>
      db.transaction(async (tx) => {
        await tx
          .delete(projectRolePerson)
          .where(
            and(eq(projectRolePerson.projectId, projectId), eq(projectRolePerson.userId, userId)),
          );
        const known = await tx
          .select({ roleId: projectRole.id })
          .from(projectRole)
          .where(inArray(projectRole.id, roleIds));
        if (known.length > 0) {
          await tx
            .insert(projectRolePerson)
            .values(known.map(({ roleId }) => ({ projectId, userId, roleId })));
        }
      }),
  };
}
