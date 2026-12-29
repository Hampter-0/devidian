import { z } from "zod";

const PERSON = "author { login avatarUrl }";

export const PULL_QUERY = `query ($id: ID!, $number: Int!) {
  node(id: $id) {
    ... on Repository {
      viewerPermission viewerDefaultMergeMethod
      mergeCommitAllowed squashMergeAllowed rebaseMergeAllowed deleteBranchOnMerge
      defaultBranchRef { name }
      pullRequest(number: $number) {
        body headRefOid headRefName state isDraft isCrossRepository viewerDidAuthor mergeStateStatus
        comments(last: 100) { nodes { id body createdAt ${PERSON} } }
        reviews(last: 100) { nodes { id body state createdAt ${PERSON} } }
        reviewThreads(last: 100) {
          nodes {
            id path line diffSide isResolved isOutdated viewerCanResolve viewerCanUnresolve
            comments(first: 50) { nodes { id body createdAt ${PERSON} } }
          }
        }
        commits(last: 1) {
          nodes {
            commit {
              statusCheckRollup {
                contexts(first: 100) {
                  nodes {
                    __typename
                    ... on CheckRun { name status conclusion detailsUrl }
                    ... on StatusContext { context state targetUrl }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}`;

export const REPLY_MUTATION = `mutation ($threadId: ID!, $body: String!) {
  addPullRequestReviewThreadReply(input: { pullRequestReviewThreadId: $threadId, body: $body }) {
    comment { id }
  }
}`;

export const RESOLVE_MUTATION = `mutation ($threadId: ID!) {
  resolveReviewThread(input: { threadId: $threadId }) { thread { id } }
}`;

export const REOPEN_MUTATION = `mutation ($threadId: ID!) {
  unresolveReviewThread(input: { threadId: $threadId }) { thread { id } }
}`;

const comment = z.object({
  id: z.string(),
  body: z.string(),
  createdAt: z.iso.datetime({ offset: true }),
  author: z.object({ login: z.string(), avatarUrl: z.string() }).nullable(),
});

const context = z.discriminatedUnion("__typename", [
  z.object({
    __typename: z.literal("CheckRun"),
    name: z.string(),
    status: z.string(),
    conclusion: z.string().nullable(),
    detailsUrl: z.string().nullable(),
  }),
  z.object({
    __typename: z.literal("StatusContext"),
    context: z.string(),
    state: z.string(),
    targetUrl: z.string().nullable(),
  }),
]);

const pull = z.object({
  body: z.string(),
  headRefOid: z.string(),
  headRefName: z.string(),
  state: z.enum(["OPEN", "CLOSED", "MERGED"]),
  isDraft: z.boolean(),
  isCrossRepository: z.boolean(),
  viewerDidAuthor: z.boolean(),
  mergeStateStatus: z.string(),
  comments: z.object({ nodes: z.array(comment) }),
  reviews: z.object({ nodes: z.array(comment.extend({ state: z.string() })) }),
  reviewThreads: z.object({
    nodes: z.array(
      z.object({
        id: z.string(),
        path: z.string(),
        line: z.number().nullable(),
        diffSide: z.enum(["LEFT", "RIGHT"]),
        isResolved: z.boolean(),
        isOutdated: z.boolean(),
        viewerCanResolve: z.boolean(),
        viewerCanUnresolve: z.boolean(),
        comments: z.object({ nodes: z.array(comment) }),
      }),
    ),
  }),
  commits: z.object({
    nodes: z.array(
      z.object({
        commit: z.object({
          statusCheckRollup: z
            .object({ contexts: z.object({ nodes: z.array(context) }) })
            .nullable(),
        }),
      }),
    ),
  }),
});

export const pullAnswerSchema = z.object({
  node: z
    .object({
      viewerPermission: z.string().nullable(),
      viewerDefaultMergeMethod: z.enum(["MERGE", "SQUASH", "REBASE"]),
      mergeCommitAllowed: z.boolean(),
      squashMergeAllowed: z.boolean(),
      rebaseMergeAllowed: z.boolean(),
      deleteBranchOnMerge: z.boolean(),
      defaultBranchRef: z.object({ name: z.string() }).nullable(),
      pullRequest: pull.nullable(),
    })
    .nullable(),
});

export type GithubPullPlace = NonNullable<z.infer<typeof pullAnswerSchema>["node"]>;
export type GithubPull = z.infer<typeof pull>;
export type GithubComment = z.infer<typeof comment>;
export type GithubCheck = z.infer<typeof context>;
