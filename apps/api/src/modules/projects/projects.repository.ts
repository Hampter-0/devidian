import {
  and,
  label,
  asc,
  eq,
  exists,
  inArray,
  isNotNull,
  isNull,
  or,
  project,
  projectMember,
  projectPin,
  projectTeam,
  teamMember,
  type Database,
} from "@devidian/db";
import { DEFAULT_LABELS } from "@devidian/shared";
import { buildProject, type ProjectSource } from "../project-templates/build-project.js";
import { existingIds, type AccessIds, type DatabaseWriter } from "./existing-ids.js";

export interface ProjectRow {
  id: string;
  key: string;
  name: string;
  color: string;
  createdById: string | null;
  archived: boolean;
  cardImages: boolean;
  memberIds: string[];
  teamIds: string[];
  pinned: boolean;
}

export type ProjectAccess = AccessIds;

export interface NewProject extends ProjectAccess {
  key: string;
  name: string;
  color: string;
  createdById: string;
}

export interface ProjectChanges {
  name?: string;
  color?: string;
  archived?: boolean;
  cardImages?: boolean;
}

export interface ProjectsRepository {
  listVisible: (userId: string, archived: boolean) => Promise<ProjectRow[]>;
  findVisible: (userId: string, key: string) => Promise<ProjectRow | undefined>;
  keyTaken: (key: string) => Promise<boolean>;
  create: (input: NewProject, template?: ProjectSource) => Promise<void>;
  update: (id: string, changes: ProjectChanges) => Promise<void>;
  setAccess: (id: string, access: ProjectAccess) => Promise<void>;
  setPinned: (id: string, userId: string, pinned: boolean) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

interface BaseRow {
  id: string;
  key: string;
  name: string;
  color: string;
  createdById: string | null;
  archivedAt: Date | null;
  cardImages: boolean;
}

function archivedFilter(archived: boolean) {
  if (archived) {
    return isNotNull(project.archivedAt);
  }
  return isNull(project.archivedAt);
}

function archivedAt(archived: boolean) {
  if (archived) {
    return new Date();
  }
  return null;
}

export function createProjectsRepository(db: Database): ProjectsRepository {
  function visibleTo(userId: string) {
    const direct = db
      .select({ one: projectMember.projectId })
      .from(projectMember)
      .where(and(eq(projectMember.projectId, project.id), eq(projectMember.userId, userId)));
    const throughTeam = db
      .select({ one: projectTeam.projectId })
      .from(projectTeam)
      .innerJoin(teamMember, eq(teamMember.teamId, projectTeam.teamId))
      .where(and(eq(projectTeam.projectId, project.id), eq(teamMember.userId, userId)));
    return or(exists(direct), exists(throughTeam));
  }

  async function withAccess(userId: string, rows: BaseRow[]): Promise<ProjectRow[]> {
    if (rows.length === 0) {
      return [];
    }
    const ids = rows.map((row) => row.id);
    const [members, teams, pins] = await Promise.all([
      db.select().from(projectMember).where(inArray(projectMember.projectId, ids)),
      db.select().from(projectTeam).where(inArray(projectTeam.projectId, ids)),
      db
        .select()
        .from(projectPin)
        .where(and(inArray(projectPin.projectId, ids), eq(projectPin.userId, userId))),
    ]);
    return rows.map(({ archivedAt: archivedOn, ...row }) => ({
      ...row,
      archived: archivedOn !== null,
      memberIds: members.filter((m) => m.projectId === row.id).map((m) => m.userId),
      teamIds: teams.filter((t) => t.projectId === row.id).map((t) => t.teamId),
      pinned: pins.some((pin) => pin.projectId === row.id),
    }));
  }

  function select() {
    return db
      .select({
        id: project.id,
        key: project.key,
        name: project.name,
        color: project.color,
        createdById: project.createdById,
        archivedAt: project.archivedAt,
        cardImages: project.cardImages,
      })
      .from(project);
  }

  async function writeAccess(tx: DatabaseWriter, id: string, access: ProjectAccess) {
    const { memberIds, teamIds } = await existingIds(tx, access);
    await tx.delete(projectMember).where(eq(projectMember.projectId, id));
    await tx.delete(projectTeam).where(eq(projectTeam.projectId, id));
    if (memberIds.length > 0) {
      await tx.insert(projectMember).values(memberIds.map((userId) => ({ projectId: id, userId })));
    }
    if (teamIds.length > 0) {
      await tx.insert(projectTeam).values(teamIds.map((teamId) => ({ projectId: id, teamId })));
    }
  }

  return {
    // Personal projects only show as My tasks.
    listVisible: async (userId, archived) => {
      const rows = await select()
        .where(and(visibleTo(userId), archivedFilter(archived), isNull(project.ownerId)))
        .orderBy(asc(project.name));
      return withAccess(userId, rows);
    },
    findVisible: async (userId, key) => {
      const rows = await select().where(and(eq(project.key, key.toUpperCase()), visibleTo(userId)));
      const [row] = await withAccess(userId, rows);
      return row;
    },
    keyTaken: async (key) => {
      const [row] = await db.select({ id: project.id }).from(project).where(eq(project.key, key));
      return row !== undefined;
    },
    create: async ({ memberIds, teamIds, ...fields }, template) => {
      await db.transaction(async (tx) => {
        const [row] = await tx.insert(project).values(fields).returning({ id: project.id });
        const projectId = row?.id ?? "";
        await writeAccess(tx, projectId, { memberIds, teamIds });
        if (template) {
          await buildProject(tx, projectId, template);
          return;
        }
        await tx.insert(label).values(DEFAULT_LABELS.map((preset) => ({ projectId, ...preset })));
      });
    },
    update: async (id, { archived, ...changes }) => {
      const values: Partial<typeof project.$inferInsert> = { ...changes, updatedAt: new Date() };
      if (archived !== undefined) {
        values.archivedAt = archivedAt(archived);
      }
      await db.update(project).set(values).where(eq(project.id, id));
    },
    setAccess: async (id, access) => {
      await db.transaction(async (tx) => {
        await writeAccess(tx, id, access);
      });
    },
    setPinned: async (id, userId, pinned) => {
      if (pinned) {
        await db.insert(projectPin).values({ projectId: id, userId }).onConflictDoNothing();
        return;
      }
      await db
        .delete(projectPin)
        .where(and(eq(projectPin.projectId, id), eq(projectPin.userId, userId)));
    },
    remove: async (id) => {
      await db.delete(project).where(eq(project.id, id));
    },
  };
}
