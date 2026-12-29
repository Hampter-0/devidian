import { and, asc, eq, section, sql, type Database } from "@devidian/db";
import type { CreateSectionInput, Section, UpdateSectionInput } from "@devidian/shared";

export interface SectionsRepository {
  list: (projectId: string) => Promise<Section[]>;
  create: (projectId: string, input: CreateSectionInput) => Promise<Section>;
  update: (
    projectId: string,
    id: string,
    changes: UpdateSectionInput,
  ) => Promise<Section | undefined>;
  remove: (projectId: string, id: string) => Promise<boolean>;
  belongsTo: (projectId: string, id: string) => Promise<boolean>;
  nameOf: (id: string) => Promise<string | undefined>;
}

const columns = { id: section.id, name: section.name, position: section.position };

function inProject(projectId: string, id: string) {
  return and(eq(section.projectId, projectId), eq(section.id, id));
}

export function createSectionsRepository(db: Database): SectionsRepository {
  return {
    nameOf: async (id) => {
      const [row] = await db.select({ name: section.name }).from(section).where(eq(section.id, id));
      return row?.name;
    },
    list: (projectId) =>
      db
        .select(columns)
        .from(section)
        .where(eq(section.projectId, projectId))
        .orderBy(asc(section.position)),
    create: async (projectId, { name, position }) => {
      const [last] = await db
        .select({ position: sql<number>`coalesce(max(${section.position}), 0)` })
        .from(section)
        .where(eq(section.projectId, projectId));
      const [row] = await db
        .insert(section)
        .values({ projectId, name, position: position ?? (last?.position ?? 0) + 1 })
        .returning(columns);
      if (!row) {
        throw new Error("Could not create the section");
      }
      return row;
    },
    update: async (projectId, id, changes) => {
      const [row] = await db
        .update(section)
        .set({ ...changes, updatedAt: new Date() })
        .where(inProject(projectId, id))
        .returning(columns);
      return row;
    },
    remove: async (projectId, id) => {
      const removed = await db
        .delete(section)
        .where(inProject(projectId, id))
        .returning({ id: section.id });
      return removed.length > 0;
    },
    belongsTo: async (projectId, id) => {
      const [row] = await db
        .select({ id: section.id })
        .from(section)
        .where(inProject(projectId, id));
      return row !== undefined;
    },
  };
}
