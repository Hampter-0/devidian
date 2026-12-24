import {
  and,
  asc,
  eq,
  isNull,
  projectTemplate,
  projectTemplateFile,
  sql,
  user,
  type Database,
  type SQL,
} from "@devidian/db";
import type { Person, TemplatePart, UpdateTemplateInput } from "@devidian/shared";
import type { Writer } from "../tasks/task-numbering.js";
import { readProject } from "./read-project.js";
import { templateContentSchema, type Snapshot } from "./template-content.js";

export interface TemplateRow extends Snapshot {
  id: string;
  name: string;
  description: string;
  shared: boolean;
  updatedAt: Date;
  createdBy: Person | null;
}

interface NewTemplate {
  name: string;
  description: string;
  shared: boolean;
  createdById: string;
}

export interface ProjectTemplatesRepository {
  // The own ones and those for everyone.
  listFor: (userId: string) => Promise<TemplateRow[]>;
  findFor: (userId: string, id: string) => Promise<TemplateRow | undefined>;
  // What a project has now.
  read: (projectId: string, parts: TemplatePart[]) => Promise<Snapshot>;
  // Both take what the project has now.
  create: (input: NewTemplate, projectId: string, parts: TemplatePart[]) => Promise<string>;
  refresh: (id: string, projectId: string, parts: TemplatePart[]) => Promise<void>;
  update: (id: string, changes: UpdateTemplateInput) => Promise<void>;
  remove: (id: string) => Promise<void>;
  // Takes away the own templates of people who are gone.
  removeOrphans: () => Promise<void>;
}

async function writeFiles(tx: Writer, templateId: string, { files }: Snapshot) {
  if (files.length > 0) {
    await tx.insert(projectTemplateFile).values(files.map((file) => ({ ...file, templateId })));
  }
}

export function createProjectTemplatesRepository(db: Database): ProjectTemplatesRepository {
  const usableBy = (userId: string) =>
    sql`(${projectTemplate.shared} or ${projectTemplate.createdById} = ${userId})`;

  async function rows(userId: string, id?: string): Promise<TemplateRow[]> {
    const chosen: SQL[] = [];
    const filesOf: SQL[] = [];
    if (id) {
      chosen.push(eq(projectTemplate.id, id));
      filesOf.push(eq(projectTemplateFile.templateId, id));
    }
    const found = await db
      .select({
        id: projectTemplate.id,
        name: projectTemplate.name,
        description: projectTemplate.description,
        shared: projectTemplate.shared,
        content: projectTemplate.content,
        updatedAt: projectTemplate.updatedAt,
        createdBy: { id: user.id, name: user.name, image: user.image },
      })
      .from(projectTemplate)
      .leftJoin(user, eq(user.id, projectTemplate.createdById))
      .where(and(usableBy(userId), ...chosen))
      .orderBy(sql`lower(${projectTemplate.name})`, asc(projectTemplate.createdAt));
    const files = await db
      .select()
      .from(projectTemplateFile)
      .where(and(...filesOf));
    return found.map((row) => ({
      ...row,
      content: templateContentSchema.parse(row.content),
      files: files.filter(({ templateId }) => templateId === row.id),
    }));
  }

  return {
    listFor: (userId) => rows(userId),
    findFor: async (userId, id) => (await rows(userId, id))[0],
    read: (projectId, parts) => readProject(db, projectId, parts),
    create: async (input, projectId, parts) => {
      const snapshot = await readProject(db, projectId, parts);
      return db.transaction(async (tx) => {
        const [row] = await tx
          .insert(projectTemplate)
          .values({ ...input, content: snapshot.content })
          .returning({ id: projectTemplate.id });
        if (!row) {
          throw new Error("Could not save the template");
        }
        await writeFiles(tx, row.id, snapshot);
        return row.id;
      });
    },
    refresh: async (id, projectId, parts) => {
      const snapshot = await readProject(db, projectId, parts);
      await db.transaction(async (tx) => {
        await tx
          .update(projectTemplate)
          .set({ content: snapshot.content, updatedAt: new Date() })
          .where(eq(projectTemplate.id, id));
        await tx.delete(projectTemplateFile).where(eq(projectTemplateFile.templateId, id));
        await writeFiles(tx, id, snapshot);
      });
    },
    update: async (id, changes) => {
      await db
        .update(projectTemplate)
        .set({ ...changes, updatedAt: new Date() })
        .where(eq(projectTemplate.id, id));
    },
    remove: async (id) => {
      await db.delete(projectTemplate).where(eq(projectTemplate.id, id));
    },
    removeOrphans: async () => {
      await db
        .delete(projectTemplate)
        .where(and(isNull(projectTemplate.createdById), eq(projectTemplate.shared, false)));
    },
  };
}
