import { and, asc, eq, inArray, label, type Database } from "@devidian/db";
import type { CreateLabelInput, Label, UpdateLabelInput } from "@devidian/shared";

export interface LabelsRepository {
  list: (projectId: string) => Promise<Label[]>;
  create: (projectId: string, input: CreateLabelInput) => Promise<Label | "duplicate">;
  update: (
    projectId: string,
    id: string,
    changes: UpdateLabelInput,
  ) => Promise<Label | "duplicate" | undefined>;
  remove: (projectId: string, id: string) => Promise<boolean>;
  allBelongTo: (projectId: string, ids: string[]) => Promise<boolean>;
}

const columns = { id: label.id, name: label.name, color: label.color };

function inProject(projectId: string, id: string) {
  return and(eq(label.projectId, projectId), eq(label.id, id));
}

async function nameTaken(db: Database, projectId: string, name: string, except?: string) {
  const rows = await db
    .select({ id: label.id })
    .from(label)
    .where(and(eq(label.projectId, projectId), eq(label.name, name)));
  return rows.some((row) => row.id !== except);
}

export function createLabelsRepository(db: Database): LabelsRepository {
  return {
    list: (projectId) =>
      db.select(columns).from(label).where(eq(label.projectId, projectId)).orderBy(asc(label.name)),
    create: async (projectId, input) => {
      if (await nameTaken(db, projectId, input.name)) {
        return "duplicate";
      }
      const [row] = await db
        .insert(label)
        .values({ projectId, ...input })
        .returning(columns);
      if (!row) {
        throw new Error("Could not create the label");
      }
      return row;
    },
    update: async (projectId, id, changes) => {
      if (changes.name && (await nameTaken(db, projectId, changes.name, id))) {
        return "duplicate";
      }
      const [row] = await db
        .update(label)
        .set({ ...changes, updatedAt: new Date() })
        .where(inProject(projectId, id))
        .returning(columns);
      return row;
    },
    remove: async (projectId, id) => {
      const removed = await db
        .delete(label)
        .where(inProject(projectId, id))
        .returning({ id: label.id });
      return removed.length > 0;
    },
    allBelongTo: async (projectId, ids) => {
      if (ids.length === 0) {
        return true;
      }
      const rows = await db
        .select({ id: label.id })
        .from(label)
        .where(and(eq(label.projectId, projectId), inArray(label.id, ids)));
      return rows.length === new Set(ids).size;
    },
  };
}
