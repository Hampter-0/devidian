import {
  and,
  asc,
  eq,
  ilike,
  inArray,
  project,
  sql,
  task,
  team,
  user,
  type Database,
} from "@devidian/db";
import type { FieldChoice, ReferenceSource } from "@devidian/shared";
import { z } from "zod";

// Something a reference field points to, with what a lookup can show of it.
export interface Referent {
  id: string;
  label: string;
  title: string;
  dueDate: string | null;
  completed: boolean;
}

// Narrows the search: by name, by ids, and to the projects the person can see.
interface Scope {
  query?: string;
  ids?: string[];
  projectIds?: string[];
}

const LIMIT = 20;

function isUuid(id: string) {
  return z.uuid().safeParse(id).success;
}

// Case-insensitive search, with % and _ taken literally.
function matches(column: Parameters<typeof ilike>[0], query: string | undefined) {
  if (query === undefined) {
    return undefined;
  }
  return ilike(column, `%${query.replace(/[\\%_]/g, "\\$&")}%`);
}

async function tasks(db: Database, { query, ids, projectIds }: Scope): Promise<Referent[]> {
  const label = sql<string>`${project.key} || '-' || ${task.number} || ' ' || ${task.title}`;
  const rows = await db
    .select({
      id: task.id,
      label,
      title: task.title,
      dueDate: task.dueDate,
      done: task.completedAt,
    })
    .from(task)
    .innerJoin(project, eq(project.id, task.projectId))
    .where(
      and(
        ids && inArray(task.id, ids),
        projectIds && inArray(task.projectId, projectIds),
        matches(label, query),
      ),
    )
    .orderBy(asc(project.key), asc(task.number))
    .limit(ids?.length ?? LIMIT);
  return rows.map(({ done, ...row }) => ({ ...row, completed: done !== null }));
}

async function named(
  db: Database,
  table: typeof project | typeof team,
  { query, ids, projectIds }: Scope,
): Promise<Referent[]> {
  const rows = await db
    .select({ id: table.id, name: table.name })
    .from(table)
    .where(
      and(
        ids && inArray(table.id, ids),
        projectIds && inArray(table.id, projectIds),
        matches(table.name, query),
      ),
    )
    .orderBy(asc(table.name))
    .limit(ids?.length ?? LIMIT);
  return rows.map(({ id, name }) => ({
    id,
    label: name,
    title: name,
    dueDate: null,
    completed: false,
  }));
}

// Projects and tasks are limited to the given projects; every team can be pointed to.
export async function findReferents(db: Database, source: ReferenceSource, given: Scope) {
  const scope = { ...given, ids: given.ids?.filter(isUuid) };
  if (scope.ids?.length === 0) {
    return [];
  }
  if (source === "teams") {
    return named(db, team, { ...scope, projectIds: undefined });
  }
  if (scope.projectIds?.length === 0) {
    return [];
  }
  if (source === "tasks") {
    return tasks(db, scope);
  }
  return named(db, project, scope);
}

export interface ReferencesRepository {
  choices: (source: ReferenceSource, query: string, projectIds: string[]) => Promise<FieldChoice[]>;
  existing: (source: ReferenceSource, ids: string[], projectIds: string[]) => Promise<string[]>;
  existingUsers: (ids: string[]) => Promise<string[]>;
}

export function createReferencesRepository(db: Database): ReferencesRepository {
  return {
    choices: async (source, query, projectIds) => {
      const found = await findReferents(db, source, { query, projectIds });
      return found.map(({ id, label }) => ({ id, label }));
    },
    existing: async (source, ids, projectIds) => {
      const found = await findReferents(db, source, { ids, projectIds });
      return found.map((item) => item.id);
    },
    existingUsers: async (ids) => {
      const valid = ids.filter(isUuid);
      if (valid.length === 0) {
        return [];
      }
      const rows = await db.select({ id: user.id }).from(user).where(inArray(user.id, valid));
      return rows.map((row) => row.id);
    },
  };
}
