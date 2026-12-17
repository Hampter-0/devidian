import {
  and,
  asc,
  customField,
  eq,
  ilike,
  inArray,
  project,
  projectField,
  sql,
  type Database,
} from "@devidian/db";
import type { Field, FieldConfig, FieldType } from "@devidian/shared";
import { numberProjectTasks, type Writer } from "./field-numbers.js";
import { replaceOptions, type OptionInput } from "./field-options.js";
import { fieldColumns, toFields } from "./field-rows.js";

export interface NewField {
  name: string;
  description: string | null;
  type: FieldType;
  config: FieldConfig;
  options: OptionInput[];
  inLibrary: boolean;
  notify: boolean;
}

export type FieldChanges = Partial<Omit<NewField, "type">>;

export interface FieldsRepository {
  forProject: (projectId: string) => Promise<Field[]>;
  find: (fieldId: string) => Promise<Field | undefined>;
  // The keys of the projects that show the field.
  projectKeys: (fieldId: string) => Promise<string[]>;
  // The fields of every project that shows this one.
  neighbours: (fieldId: string) => Promise<Field[]>;
  library: (query: string) => Promise<Field[]>;
  create: (projectId: string, input: NewField, createdById: string) => Promise<Field>;
  link: (projectId: string, fieldId: string) => Promise<void>;
  unlink: (projectId: string, fieldId: string) => Promise<boolean>;
  update: (fieldId: string, changes: FieldChanges) => Promise<Field | undefined>;
}

async function addToProject(tx: Writer, projectId: string, fieldId: string, type: string) {
  const [last] = await tx
    .select({ position: sql<number>`coalesce(max(${projectField.position}), 0)` })
    .from(projectField)
    .where(eq(projectField.projectId, projectId));
  await tx
    .insert(projectField)
    .values({ projectId, fieldId, position: (last?.position ?? 0) + 1 })
    .onConflictDoNothing();
  if (type === "id") {
    await numberProjectTasks(tx, projectId, fieldId);
  }
}

export function createFieldsRepository(db: Database): FieldsRepository {
  async function find(fieldId: string) {
    const rows = await db.select(fieldColumns).from(customField).where(eq(customField.id, fieldId));
    const [found] = await toFields(db, rows);
    return found;
  }

  async function projectIds(fieldId: string) {
    const rows = await db
      .select({ id: projectField.projectId })
      .from(projectField)
      .where(eq(projectField.fieldId, fieldId));
    return rows.map((row) => row.id);
  }

  return {
    find,
    projectKeys: async (fieldId) => {
      const rows = await db
        .select({ key: project.key })
        .from(projectField)
        .innerJoin(project, eq(project.id, projectField.projectId))
        .where(eq(projectField.fieldId, fieldId));
      return rows.map((row) => row.key);
    },
    forProject: async (projectId) => {
      const rows = await db
        .select(fieldColumns)
        .from(projectField)
        .innerJoin(customField, eq(customField.id, projectField.fieldId))
        .where(eq(projectField.projectId, projectId))
        .orderBy(asc(projectField.position));
      return toFields(db, rows);
    },
    neighbours: async (fieldId) => {
      const projects = db
        .select({ id: projectField.projectId })
        .from(projectField)
        .where(eq(projectField.fieldId, fieldId));
      const rows = await db
        .selectDistinct(fieldColumns)
        .from(projectField)
        .innerJoin(customField, eq(customField.id, projectField.fieldId))
        .where(inArray(projectField.projectId, projects));
      return toFields(db, rows);
    },
    library: async (query) => {
      const rows = await db
        .select(fieldColumns)
        .from(customField)
        .where(
          and(
            eq(customField.inLibrary, true),
            ilike(customField.name, `%${query.replace(/[\\%_]/g, "\\$&")}%`),
          ),
        )
        .orderBy(asc(customField.name));
      return toFields(db, rows);
    },
    create: async (projectId, { options, ...input }, createdById) => {
      const id = await db.transaction(async (tx) => {
        const [row] = await tx
          .insert(customField)
          .values({ ...input, createdById })
          .returning({ id: customField.id });
        if (!row) {
          throw new Error("Could not create the field");
        }
        await replaceOptions(tx, row.id, options);
        await addToProject(tx, projectId, row.id, input.type);
        return row.id;
      });
      const created = await find(id);
      if (!created) {
        throw new Error("Could not read the new field");
      }
      return created;
    },
    link: async (projectId, fieldId) => {
      const [row] = await db
        .select({ type: customField.type })
        .from(customField)
        .where(eq(customField.id, fieldId));
      await db.transaction((tx) => addToProject(tx, projectId, fieldId, row?.type ?? ""));
    },
    // A field that isn't in the library goes, values and all, when its last project drops it.
    unlink: async (projectId, fieldId) => {
      const removed = await db
        .delete(projectField)
        .where(and(eq(projectField.projectId, projectId), eq(projectField.fieldId, fieldId)))
        .returning({ id: projectField.fieldId });
      if (removed.length === 0) {
        return false;
      }
      const field = await find(fieldId);
      if (field && !field.inLibrary && (await projectIds(fieldId)).length === 0) {
        await db.delete(customField).where(eq(customField.id, fieldId));
      }
      return true;
    },
    update: async (fieldId, { options, ...changes }) => {
      await db.transaction(async (tx) => {
        await tx
          .update(customField)
          .set({ ...changes, updatedAt: new Date() })
          .where(eq(customField.id, fieldId));
        if (options) {
          await replaceOptions(tx, fieldId, options);
        }
      });
      return find(fieldId);
    },
  };
}
