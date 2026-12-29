import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { id, timestamps } from "./columns.js";
import { project } from "./project.js";
import { section } from "./section.js";

// Match the schemas for repositories in @devidian/shared.
export const repoProvider = pgEnum("repo_provider", ["github", "gitlab"]);
export const repoChecks = pgEnum("repo_checks", ["passed", "failed", "running"]);
export const pullState = pgEnum("pull_state", ["draft", "open", "merged", "closed"]);
export const pullReview = pgEnum("pull_review", ["approved", "changes_requested", "needed"]);

// The app the workspace made on GitHub, so there is one at most. What is secret is encrypted.
export const githubApp = pgTable("github_app", {
  id: bigint({ mode: "number" }).primaryKey(),
  slug: text().notNull(),
  name: text().notNull(),
  url: text().notNull(),
  clientId: text().notNull(),
  clientSecret: text().notNull(),
  privateKey: text().notNull(),
  // Without one GitHub doesn't tell about changes.
  webhookSecret: text(),
  createdById: uuid().references(() => user.id, { onDelete: "set null" }),
  ...timestamps(),
});

export const repository = pgTable(
  "repository",
  {
    id: id(),
    projectId: uuid()
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    provider: repoProvider().notNull(),
    // Where the host is, such as https://gitlab.com.
    host: text().notNull(),
    // Stays the same when it gets another name.
    externalId: text().notNull(),
    path: text().notNull(),
    url: text().notNull(),
    defaultBranch: text(),
    // Only for GitHub.
    installationId: bigint({ mode: "number" }),
    // Only for GitLab, and encrypted.
    token: text(),
    // What GitLab sends along when something changed, to know it is GitLab. Encrypted too.
    hookSecret: text(),
    hookId: bigint({ mode: "number" }),
    startedSectionId: uuid().references(() => section.id, { onDelete: "set null" }),
    openedSectionId: uuid().references(() => section.id, { onDelete: "set null" }),
    mergedSectionId: uuid().references(() => section.id, { onDelete: "set null" }),
    completesTasks: boolean().notNull().default(true),
    createdById: uuid().references(() => user.id, { onDelete: "set null" }),
    syncedAt: timestamp({ withTimezone: true }),
    // Null when it should be read right away.
    triedAt: timestamp({ withTimezone: true }),
    problem: text(),
    ...timestamps(),
  },
  (table) => [
    unique().on(table.projectId, table.provider, table.host, table.externalId),
    index().on(table.externalId),
  ],
);

export const repoBranch = pgTable(
  "repo_branch",
  {
    repositoryId: uuid()
      .notNull()
      .references(() => repository.id, { onDelete: "cascade" }),
    name: text().notNull(),
    url: text().notNull(),
    checks: repoChecks(),
    title: text().notNull(),
    author: text().notNull(),
    committedAt: timestamp({ withTimezone: true }).notNull(),
    tasks: text().array().notNull(),
  },
  (table) => [primaryKey({ columns: [table.repositoryId, table.name] })],
);

export const repoPull = pgTable(
  "repo_pull",
  {
    repositoryId: uuid()
      .notNull()
      .references(() => repository.id, { onDelete: "cascade" }),
    number: integer().notNull(),
    title: text().notNull(),
    url: text().notNull(),
    state: pullState().notNull(),
    branch: text().notNull(),
    target: text().notNull(),
    // A name and a picture.
    author: jsonb(),
    checks: repoChecks(),
    review: pullReview(),
    createdAt: timestamp({ withTimezone: true }).notNull(),
    updatedAt: timestamp({ withTimezone: true }).notNull(),
    tasks: text().array().notNull(),
  },
  (table) => [primaryKey({ columns: [table.repositoryId, table.number] })],
);

// Someone's own account on GitHub or GitLab, to review and merge as themselves.
export const codeAccount = pgTable(
  "code_account",
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    provider: repoProvider().notNull(),
    host: text().notNull(),
    // Their number there, to know them from what happens in a repository.
    externalId: text().notNull(),
    name: text().notNull(),
    // Both encrypted. Only GitHub gives a token to get the next one with.
    token: text().notNull(),
    refreshToken: text(),
    expiresAt: timestamp({ withTimezone: true }),
    ...timestamps(),
  },
  (table) => [
    unique().on(table.userId, table.provider, table.host),
    index().on(table.provider, table.host, table.externalId),
  ],
);
