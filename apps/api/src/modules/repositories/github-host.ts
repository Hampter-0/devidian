import {
  repoCommitSchema,
  type PullReview,
  type PullState,
  type RepoChecks,
} from "@devidian/shared";
import { z } from "zod";
import type { GithubClient } from "./github-client.js";
import { dateOrNull, RepoHostError, type HostPull, type RepoHost } from "./repo-host.js";

const COMMIT = `
  messageHeadline url oid committedDate
  author { name }
  statusCheckRollup { state }
`;

const ACCOUNT = "__typename ... on User { databaseId }";

export const SNAPSHOT_QUERY = `query ($id: ID!) {
  node(id: $id) {
    ... on Repository {
      nameWithOwner
      url
      defaultBranchRef { name }
      refs(refPrefix: "refs/heads/", first: 100, orderBy: { field: TAG_COMMIT_DATE, direction: DESC }) {
        nodes { name target { ... on Commit { ${COMMIT} } } }
      }
      pullRequests(first: 60, orderBy: { field: UPDATED_AT, direction: DESC }) {
        nodes {
          number title url state isDraft isCrossRepository headRefName baseRefName reviewDecision createdAt updatedAt mergedAt
          author { login avatarUrl ${ACCOUNT} }
          mergedBy { ${ACCOUNT} }
          commits(last: 1) { nodes { commit { statusCheckRollup { state } } } }
        }
      }
    }
  }
}`;

export const COMMITS_QUERY = `query ($id: ID!, $branch: String!) {
  node(id: $id) {
    ... on Repository {
      ref(qualifiedName: $branch) {
        target { ... on Commit { history(first: 50) { nodes { ${COMMIT} } } } }
      }
    }
  }
}`;

const rollup = z.object({ state: z.string() }).nullable();
const date = z.iso.datetime({ offset: true });
const account = z.object({ databaseId: z.number().nullish() }).nullable();

const commit = z.object({
  messageHeadline: z.string(),
  url: z.string(),
  oid: z.string(),
  committedDate: date,
  author: z.object({ name: z.string().nullable() }).nullable(),
  statusCheckRollup: rollup,
});

const pull = z.object({
  number: z.number(),
  title: z.string(),
  url: z.string(),
  state: z.enum(["OPEN", "CLOSED", "MERGED"]),
  isDraft: z.boolean(),
  isCrossRepository: z.boolean(),
  headRefName: z.string(),
  baseRefName: z.string(),
  reviewDecision: z.string().nullable(),
  createdAt: date,
  mergedAt: date.nullable(),
  updatedAt: date,
  author: z
    .object({ login: z.string(), avatarUrl: z.string(), databaseId: z.number().nullish() })
    .nullable(),
  mergedBy: account,
  commits: z.object({
    nodes: z.array(z.object({ commit: z.object({ statusCheckRollup: rollup }) })),
  }),
});

const snapshotSchema = z.object({
  node: z
    .object({
      nameWithOwner: z.string(),
      url: z.string(),
      defaultBranchRef: z.object({ name: z.string() }).nullable(),
      refs: z.object({ nodes: z.array(z.object({ name: z.string(), target: commit })) }).nullable(),
      pullRequests: z.object({ nodes: z.array(pull) }),
    })
    .nullable(),
});

const commitsSchema = z.object({
  node: z
    .object({
      ref: z
        .object({ target: z.object({ history: z.object({ nodes: z.array(commit) }) }) })
        .nullable(),
    })
    .nullable(),
});

const CHECKS: Record<string, RepoChecks> = {
  SUCCESS: "passed",
  FAILURE: "failed",
  ERROR: "failed",
  PENDING: "running",
  EXPECTED: "running",
};
const REVIEWS: Record<string, PullReview> = {
  APPROVED: "approved",
  CHANGES_REQUESTED: "changes_requested",
  REVIEW_REQUIRED: "needed",
};

function checksOf(found: z.infer<typeof rollup> | undefined) {
  return CHECKS[found?.state ?? ""] ?? null;
}

function stateOf({ state, isDraft }: z.infer<typeof pull>): PullState {
  if (state === "MERGED") {
    return "merged";
  }
  if (state === "CLOSED") {
    return "closed";
  }
  if (isDraft) {
    return "draft";
  }
  return "open";
}

function toPull(row: z.infer<typeof pull>): HostPull {
  const { number, title, url, author, mergedBy } = row;
  return {
    number,
    title,
    url,
    state: stateOf(row),
    branch: row.headRefName,
    target: row.baseRefName,
    fromOutside: row.isCrossRepository,
    author: author && { name: author.login, image: author.avatarUrl },
    accountIds: {
      opened: author?.databaseId?.toString() ?? null,
      merged: mergedBy?.databaseId?.toString() ?? null,
    },
    checks: checksOf(row.commits.nodes[0]?.commit.statusCheckRollup),
    review: REVIEWS[row.reviewDecision ?? ""] ?? null,
    createdAt: new Date(row.createdAt),
    mergedAt: dateOrNull(row.mergedAt),
    updatedAt: new Date(row.updatedAt),
  };
}

export function createGithubHost(
  client: Pick<GithubClient, "query">,
  installationId: number,
  id: string,
): RepoHost {
  return {
    snapshot: async () => {
      const { node } = snapshotSchema.parse(
        await client.query(installationId, SNAPSHOT_QUERY, { id }),
      );
      if (!node) {
        throw new RepoHostError("The app on GitHub can't see this repository anymore");
      }
      const { nameWithOwner: path, url, defaultBranchRef, refs, pullRequests } = node;
      return {
        externalId: id,
        path,
        url,
        defaultBranch: defaultBranchRef?.name ?? null,
        branches: (refs?.nodes ?? []).map(({ name, target }) => ({
          name,
          url: `${url}/tree/${name.split("/").map(encodeURIComponent).join("/")}`,
          checks: checksOf(target.statusCheckRollup),
          title: target.messageHeadline,
          author: target.author?.name ?? "",
          committedAt: new Date(target.committedDate),
        })),
        pulls: pullRequests.nodes.map(toPull),
      };
    },
    commits: async (branch) => {
      const variables = { id, branch: `refs/heads/${branch}` };
      const { node } = commitsSchema.parse(
        await client.query(installationId, COMMITS_QUERY, variables),
      );
      const nodes = node?.ref?.target.history.nodes ?? [];
      return nodes.map(({ oid, messageHeadline, url, author, committedDate }) =>
        repoCommitSchema.parse({
          sha: oid,
          title: messageHeadline,
          url,
          author: author?.name ?? "",
          committedAt: new Date(committedDate).toISOString(),
        }),
      );
    },
  };
}
