import { z } from "zod";
import {
  repoChecksSchema,
  repoPersonSchema,
  repoProviderSchema,
  repoPullSchema,
} from "./repositories.js";

export const MERGE_METHODS = ["merge", "squash", "rebase"] as const;
export const mergeMethodSchema = z.enum(MERGE_METHODS);
export const patchSideSchema = z.enum(["old", "new"]);

const TEXT_MAX = 60_000;
const text = z.string().trim().max(TEXT_MAX, "That's too long");
const filledIn = text.min(1, "Write something first");

export const pullCommentSchema = z.object({
  id: z.string(),
  author: repoPersonSchema.nullable(),
  body: z.string(),
  createdAt: z.iso.datetime(),
});

export const pullRemarkSchema = pullCommentSchema.extend({
  // What the person thought of it, when it came with a review.
  verdict: z.enum(["approved", "changes_requested", "dismissed"]).nullable(),
});

// Comments about one line.
export const pullThreadSchema = z.object({
  id: z.string(),
  path: z.string(),
  side: patchSideSchema,
  // Null when the line changed since.
  line: z.number().nullable(),
  resolved: z.boolean(),
  canResolve: z.boolean(),
  comments: z.array(pullCommentSchema),
});

export const pullFileSchema = z.object({
  path: z.string(),
  oldPath: z.string().nullable(),
  change: z.enum(["added", "removed", "changed", "renamed"]),
  additions: z.number(),
  deletions: z.number(),
  // Null when it has no text, or too much of it.
  patch: z.string().nullable(),
});

export const pullCheckSchema = z.object({
  name: z.string(),
  // Null when it was skipped.
  state: repoChecksSchema.nullable(),
  url: z.string().nullable(),
});

export const pullDetailsSchema = z.object({
  body: z.string(),
  // The commit it is at, so nobody approves or merges something they didn't see.
  headSha: z.string(),
  checks: z.array(pullCheckSchema),
  remarks: z.array(pullRemarkSchema),
  threads: z.array(pullThreadSchema),
  files: z.array(pullFileSchema),
  // Whether there are more files than are given here.
  hasMoreFiles: z.boolean(),
  canApprove: z.boolean(),
  canRequestChanges: z.boolean(),
  merge: z.object({
    allowed: z.boolean(),
    // Why it can't be merged now, or by this person.
    problem: z.string().nullable(),
    methods: z.array(mergeMethodSchema),
    canDeleteBranch: z.boolean(),
  }),
});

export const pullPageSchema = z.object({
  repository: z.object({
    id: z.string(),
    provider: repoProviderSchema,
    path: z.string(),
    // Where it is, such as https://gitlab.com.
    host: z.string(),
  }),
  pull: repoPullSchema,
  // Null until this person connects their own account there.
  details: pullDetailsSchema.nullable(),
});

export const reviewPullSchema = z.object({
  verdict: z.enum(["approve", "request_changes", "comment"]),
  headSha: z.string().min(1),
  body: text,
  comments: z
    .array(
      z.object({
        path: z.string().min(1),
        side: patchSideSchema,
        line: z.number().int().positive(),
        body: filledIn,
      }),
    )
    .max(200),
});

export const commentPullSchema = z.object({ body: filledIn });
export const replyPullSchema = z.object({ threadId: z.string().min(1).max(500), body: filledIn });
export const resolvePullThreadSchema = z.object({
  threadId: z.string().min(1).max(500),
  resolved: z.boolean(),
});
export const mergePullSchema = z.object({
  method: mergeMethodSchema,
  headSha: z.string().min(1),
  deletesBranch: z.boolean(),
});

// What git takes as the name of a branch.
const NOT_IN_BRANCH = /[\s~^:?*[\\\p{Cc}]|\.\.|@\{|\/\/|\/\.|\.lock(?:\/|$)|^[-/.]|[/.]$|^@$/u;
const branchName = z
  .string()
  .trim()
  .min(1, "Fill in a name")
  .max(200)
  .refine((name) => !NOT_IN_BRANCH.test(name), "Git doesn't take this name");

export const createBranchSchema = z.object({ name: branchName, from: branchName });
export const createdBranchSchema = z.object({ name: z.string(), url: z.string() });

// Someone's own account where the code is, to do things there as themselves.
export const codeAccountSchema = z.object({
  id: z.string(),
  provider: repoProviderSchema,
  host: z.string(),
  name: z.string(),
});
export const codeAccountsSchema = z.array(codeAccountSchema);
// Where to go on after GitHub, on this server.
export const connectGithubAccountSchema = z.object({
  next: z
    .string()
    .max(500)
    .regex(/^\/(?![/\\])/),
});
export const connectGitlabAccountSchema = z.object({
  repositoryId: z.uuid(),
  token: z.string().trim().min(1, "Fill in an access token").max(500),
});
export const goOnSchema = z.object({ url: z.string() });

const SLUG_MAX = 50;

// Such as "dev-42-feed-the-hampter".
export function branchNameFor(ref: string, title: string) {
  const words = title
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z\d]+/g, "-")
    .slice(0, SLUG_MAX)
    .replace(/^-+|-+$/g, "");
  return [ref.toLowerCase(), words].filter(Boolean).join("-");
}

export type MergeMethod = z.infer<typeof mergeMethodSchema>;
export type PullComment = z.infer<typeof pullCommentSchema>;
export type PullRemark = z.infer<typeof pullRemarkSchema>;
export type PullThread = z.infer<typeof pullThreadSchema>;
export type PullFile = z.infer<typeof pullFileSchema>;
export type PullCheck = z.infer<typeof pullCheckSchema>;
export type PullDetails = z.infer<typeof pullDetailsSchema>;
export type PullPage = z.infer<typeof pullPageSchema>;
export type ReviewPullInput = z.infer<typeof reviewPullSchema>;
export type MergePullInput = z.infer<typeof mergePullSchema>;
export type CreateBranchInput = z.infer<typeof createBranchSchema>;
export type CreatedBranch = z.infer<typeof createdBranchSchema>;
export type CodeAccount = z.infer<typeof codeAccountSchema>;
