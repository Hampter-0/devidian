import {
  account,
  and,
  asc,
  codeAccount,
  desc,
  eq,
  inArray,
  isNull,
  lt,
  ne,
  or,
  project,
  repoBranch,
  repository,
  repoPull,
  sql,
  task,
  taskNumber,
  user,
  type Database,
} from "@devidian/db";
import type { RepoProvider, SessionUser } from "@devidian/shared";

export type RepositoryRow = typeof repository.$inferSelect & { projectKey: string };
export type BranchRow = Omit<typeof repoBranch.$inferSelect, "author"> & { author: string };
export type PullRow = typeof repoPull.$inferSelect;

type NewRepository = Pick<
  typeof repository.$inferInsert,
  | "projectId"
  | "provider"
  | "host"
  | "externalId"
  | "path"
  | "url"
  | "defaultBranch"
  | "installationId"
  | "token"
  | "createdById"
>;
export type RepositoryChanges = Partial<typeof repository.$inferInsert>;

export interface SnapshotRows {
  about: RepositoryChanges;
  branches: BranchRow[];
  pulls: PullRow[];
}

export interface RepositoriesRepository {
  list: (projectId: string) => Promise<RepositoryRow[]>;
  find: (id: string) => Promise<RepositoryRow | undefined>;
  // Undefined when the project has it already.
  create: (input: NewRepository) => Promise<string | undefined>;
  update: (id: string, changes: RepositoryChanges) => Promise<void>;
  remove: (id: string) => Promise<void>;
  // Those that weren't read since these moments; hooked ones hear about changes themselves.
  due: (before: { hooked: Date; others: Date }, githubTells: boolean) => Promise<RepositoryRow[]>;
  // Reads them again as soon as possible.
  hurry: (provider: RepoProvider, externalId: string) => Promise<void>;
  branches: (repositoryIds: string[]) => Promise<BranchRow[]>;
  // The open ones, and those that closed last.
  pulls: (repositoryIds: string[]) => Promise<PullRow[]>;
  pullsByNumber: (repositoryId: string, numbers: number[]) => Promise<PullRow[]>;
  save: (repositoryId: string, rows: SnapshotRows) => Promise<void>;
  // The tasks with these numbers, also those that went to another project.
  taskIds: (projectId: string, numbers: number[]) => Promise<Map<number, string>>;
  // What a task is called in its project, and in those it left.
  refsOf: (taskId: string) => Promise<{ projectId: string; key: string; number: number }[]>;
  hasOpenPull: (projectId: string, ref: string) => Promise<boolean>;
  person: (userId: string) => Promise<SessionUser | undefined>;
  // Whose account this is where the repository is.
  personWith: (
    place: Pick<RepositoryRow, "provider" | "host">,
    accountId: string,
  ) => Promise<SessionUser | undefined>;
}

const CLOSED_SHOWN = 100;

const person = {
  id: user.id,
  name: user.name,
  email: user.email,
  image: user.image,
  role: user.role,
  mustChangePassword: user.mustChangePassword,
  timezone: user.timezone,
  twoFactorEnabled: user.twoFactorEnabled,
};

export function createRepositoriesRepository(db: Database): RepositoriesRepository {
  function select() {
    return db
      .select({ repository, projectKey: project.key })
      .from(repository)
      .innerJoin(project, eq(project.id, repository.projectId))
      .orderBy(asc(repository.createdAt))
      .$dynamic();
  }

  function toRows(rows: { repository: typeof repository.$inferSelect; projectKey: string }[]) {
    return rows.map((row) => ({ ...row.repository, projectKey: row.projectKey }));
  }

  const isOpen = inArray(repoPull.state, ["open", "draft"]);

  return {
    list: async (projectId) => toRows(await select().where(eq(repository.projectId, projectId))),
    find: async (id) => toRows(await select().where(eq(repository.id, id)))[0],
    create: async (input) => {
      const [row] = await db
        .insert(repository)
        .values(input)
        .onConflictDoNothing()
        .returning({ id: repository.id });
      return row?.id;
    },
    update: async (id, changes) => {
      await db.update(repository).set(changes).where(eq(repository.id, id));
    },
    remove: async (id) => {
      await db.delete(repository).where(eq(repository.id, id));
    },
    due: async ({ hooked, others }, githubTells) => {
      const tells = sql<boolean>`(${repository.hookId} is not null or (${repository.provider} = 'github' and ${githubTells}))`;
      const isDue = or(
        isNull(repository.triedAt),
        lt(repository.triedAt, hooked),
        and(sql`not ${tells}`, lt(repository.triedAt, others)),
      );
      return toRows(await select().where(isDue));
    },
    hurry: async (provider, externalId) => {
      await db
        .update(repository)
        .set({ triedAt: null })
        .where(and(eq(repository.provider, provider), eq(repository.externalId, externalId)));
    },
    branches: (repositoryIds) =>
      db
        .select()
        .from(repoBranch)
        .where(inArray(repoBranch.repositoryId, repositoryIds))
        .orderBy(desc(repoBranch.committedAt), asc(repoBranch.name)),
    pulls: async (repositoryIds) => {
      const mine = inArray(repoPull.repositoryId, repositoryIds);
      const [open, closed] = await Promise.all([
        db.select().from(repoPull).where(and(mine, isOpen)).orderBy(desc(repoPull.updatedAt)),
        db
          .select()
          .from(repoPull)
          .where(and(mine, inArray(repoPull.state, ["merged", "closed"])))
          .orderBy(desc(repoPull.updatedAt))
          .limit(CLOSED_SHOWN),
      ]);
      return [...open, ...closed];
    },
    pullsByNumber: (repositoryId, numbers) =>
      db
        .select()
        .from(repoPull)
        .where(and(eq(repoPull.repositoryId, repositoryId), inArray(repoPull.number, numbers))),
    save: async (repositoryId, { about, branches, pulls }) => {
      await db.transaction(async (tx) => {
        await tx.update(repository).set(about).where(eq(repository.id, repositoryId));
        await tx.delete(repoBranch).where(eq(repoBranch.repositoryId, repositoryId));
        if (branches.length > 0) {
          await tx.insert(repoBranch).values(branches);
        }
        for (const pull of pulls) {
          await tx
            .insert(repoPull)
            .values(pull)
            .onConflictDoUpdate({ target: [repoPull.repositoryId, repoPull.number], set: pull });
        }
      });
    },
    taskIds: async (projectId, numbers) => {
      const [here, left] = await Promise.all([
        db
          .select({ number: task.number, taskId: task.id })
          .from(task)
          .where(and(eq(task.projectId, projectId), inArray(task.number, numbers))),
        db
          .select({ number: taskNumber.number, taskId: taskNumber.taskId })
          .from(taskNumber)
          .where(and(eq(taskNumber.projectId, projectId), inArray(taskNumber.number, numbers))),
      ]);
      return new Map([...left, ...here].map(({ number, taskId }) => [number, taskId]));
    },
    refsOf: async (taskId) => {
      const [here, left] = await Promise.all([
        db
          .select({ projectId: project.id, key: project.key, number: task.number })
          .from(task)
          .innerJoin(project, eq(project.id, task.projectId))
          .where(eq(task.id, taskId)),
        db
          .select({ projectId: project.id, key: project.key, number: taskNumber.number })
          .from(taskNumber)
          .innerJoin(task, eq(task.id, taskNumber.taskId))
          .innerJoin(project, eq(project.id, taskNumber.projectId))
          .where(and(eq(taskNumber.taskId, taskId), ne(taskNumber.projectId, task.projectId))),
      ]);
      return [...here, ...left];
    },
    hasOpenPull: async (projectId, ref) => {
      const [row] = await db
        .select({ number: repoPull.number })
        .from(repoPull)
        .innerJoin(repository, eq(repository.id, repoPull.repositoryId))
        .where(
          and(eq(repository.projectId, projectId), isOpen, sql`${ref} = any(${repoPull.tasks})`),
        )
        .limit(1);
      return row !== undefined;
    },
    person: async (userId) => {
      const [row] = await db.select(person).from(user).where(eq(user.id, userId));
      return row;
    },
    personWith: async ({ provider, host }, accountId) => {
      const isTheirs = and(
        eq(codeAccount.provider, provider),
        eq(codeAccount.host, host),
        eq(codeAccount.externalId, accountId),
      );
      const [connected] = await db
        .select(person)
        .from(codeAccount)
        .innerJoin(user, eq(user.id, codeAccount.userId))
        .where(isTheirs)
        .limit(1);
      if (connected || provider !== "github") {
        return connected;
      }
      const [row] = await db
        .select(person)
        .from(account)
        .innerJoin(user, eq(user.id, account.userId))
        .where(and(eq(account.providerId, "github"), eq(account.accountId, accountId)));
      return row;
    },
  };
}
