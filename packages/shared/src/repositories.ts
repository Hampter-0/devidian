import { z } from "zod";

export const REPO_PROVIDERS = ["github", "gitlab"] as const;
export const repoProviderSchema = z.enum(REPO_PROVIDERS);

export const repoChecksSchema = z.enum(["passed", "failed", "running"]);
export const pullStateSchema = z.enum(["draft", "open", "merged", "closed"]);
export const pullReviewSchema = z.enum(["approved", "changes_requested", "needed"]);

export const repoPersonSchema = z.object({
  name: z.string(),
  image: z.string().nullable(),
});

export const repositorySchema = z.object({
  id: z.string(),
  projectKey: z.string(),
  provider: repoProviderSchema,
  // Its name with the owner or group in front, such as "hampter/seeds".
  path: z.string(),
  url: z.string(),
  defaultBranch: z.string().nullable(),
  // The sections its tasks move to when a branch, a pull request or a merge is there; null leaves
  // them where they are.
  startedSectionId: z.string().nullable(),
  openedSectionId: z.string().nullable(),
  mergedSectionId: z.string().nullable(),
  completesTasks: z.boolean(),
  // Null until it was read for the first time.
  syncedAt: z.iso.datetime().nullable(),
  // Why it could not be read the last time.
  problem: z.string().nullable(),
});

export const repoBranchSchema = z.object({
  repositoryId: z.string(),
  name: z.string(),
  url: z.string(),
  checks: repoChecksSchema.nullable(),
  // About the last commit on it.
  title: z.string(),
  author: z.string(),
  committedAt: z.iso.datetime(),
  // The tasks it is for, such as DEV-42.
  tasks: z.array(z.string()),
});

export const repoPullSchema = z.object({
  repositoryId: z.string(),
  number: z.number(),
  title: z.string(),
  url: z.string(),
  state: pullStateSchema,
  branch: z.string(),
  target: z.string(),
  author: repoPersonSchema.nullable(),
  checks: repoChecksSchema.nullable(),
  // Null when nobody was asked, or the host doesn't tell.
  review: pullReviewSchema.nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  tasks: z.array(z.string()),
});

export const projectCodeSchema = z.object({
  repositories: z.array(repositorySchema),
  branches: z.array(repoBranchSchema),
  pulls: z.array(repoPullSchema),
});

export const repoCommitSchema = z.object({
  sha: z.string(),
  title: z.string(),
  url: z.string(),
  author: z.string(),
  committedAt: z.iso.datetime(),
});
export const repoCommitsSchema = z.array(repoCommitSchema);

const accessToken = z.string().trim().min(1, "Fill in an access token").max(500);

export const connectRepositorySchema = z.discriminatedUnion("provider", [
  z.object({ provider: z.literal("github"), externalId: z.string().min(1, "Pick a repository") }),
  z.object({
    provider: z.literal("gitlab"),
    url: z
      .url({ protocol: /^https?$/, error: "Use the address of the project, with https://" })
      .max(2000),
    token: accessToken,
  }),
]);

export const updateRepositorySchema = z
  .object({
    startedSectionId: z.uuid().nullable(),
    openedSectionId: z.uuid().nullable(),
    mergedSectionId: z.uuid().nullable(),
    completesTasks: z.boolean(),
    // A new one for GitLab, for when the old one ran out.
    token: accessToken,
  })
  .partial();

export const githubAppSchema = z.object({
  name: z.string(),
  // Where its settings are, and where to choose the repositories it can see.
  url: z.string(),
  installUrl: z.string(),
  // Whether GitHub can tell this server about changes itself.
  hearsChanges: z.boolean(),
});
export const githubAppStateSchema = z.object({ app: githubAppSchema.nullable() });

export const makeGithubAppSchema = z.object({
  // An organisation to make it for; the person's own account without one.
  organization: z
    .string()
    .trim()
    .regex(/^[a-z\d](?:[a-z\d-]{0,38})$/i, "Use the name from the address of the organisation")
    .optional(),
});
// What the browser takes to GitHub, as a form.
export const githubManifestSchema = z.object({ action: z.string(), manifest: z.string() });

export const githubRepositorySchema = z.object({
  externalId: z.string(),
  path: z.string(),
  private: z.boolean(),
});
export const githubRepositoriesSchema = z.array(githubRepositorySchema);

export type RepoProvider = z.infer<typeof repoProviderSchema>;
export type RepoChecks = z.infer<typeof repoChecksSchema>;
export type PullState = z.infer<typeof pullStateSchema>;
export type PullReview = z.infer<typeof pullReviewSchema>;
export type Repository = z.infer<typeof repositorySchema>;
export type RepoBranch = z.infer<typeof repoBranchSchema>;
export type RepoPull = z.infer<typeof repoPullSchema>;
export type ProjectCode = z.infer<typeof projectCodeSchema>;
export type RepoCommit = z.infer<typeof repoCommitSchema>;
export type ConnectRepositoryInput = z.infer<typeof connectRepositorySchema>;
export type UpdateRepositoryInput = z.infer<typeof updateRepositorySchema>;
export type GithubApp = z.infer<typeof githubAppSchema>;
export type MakeGithubAppInput = z.infer<typeof makeGithubAppSchema>;
export type GithubManifest = z.infer<typeof githubManifestSchema>;
export type GithubRepository = z.infer<typeof githubRepositorySchema>;
