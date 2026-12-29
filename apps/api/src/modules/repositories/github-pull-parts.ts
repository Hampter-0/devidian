import type {
  MergeMethod,
  PullCheck,
  PullComment,
  PullDetails,
  PullRemark,
  PullThread,
  RepoChecks,
} from "@devidian/shared";
import type {
  GithubCheck,
  GithubComment,
  GithubPull,
  GithubPullPlace,
} from "./github-pull-query.js";
import { withoutHtmlComments } from "./pull-host.js";

const STATES: Record<string, RepoChecks> = {
  SUCCESS: "passed",
  FAILURE: "failed",
  ERROR: "failed",
  TIMED_OUT: "failed",
  CANCELLED: "failed",
  ACTION_REQUIRED: "failed",
  STARTUP_FAILURE: "failed",
  PENDING: "running",
  EXPECTED: "running",
};

const VERDICTS: Record<string, PullRemark["verdict"]> = {
  APPROVED: "approved",
  CHANGES_REQUESTED: "changes_requested",
  DISMISSED: "dismissed",
};

const MERGE_PROBLEMS: Record<string, string> = {
  DIRTY: "It has conflicts that have to be solved first",
  BLOCKED: "The rules of the repository don't allow it yet, such as a missing review or check",
  BEHIND: "The branch has to be brought up to date first",
};

const CAN_WRITE = ["WRITE", "MAINTAIN", "ADMIN"];

function toCheck(check: GithubCheck): PullCheck {
  if (check.__typename === "StatusContext") {
    const { context, state, targetUrl } = check;
    return { name: context, state: STATES[state] ?? null, url: targetUrl };
  }
  const { name, status, conclusion, detailsUrl: url } = check;
  if (status !== "COMPLETED") {
    return { name, state: "running", url };
  }
  return { name, state: STATES[conclusion ?? ""] ?? null, url };
}

function toComment({ id, body, createdAt, author }: GithubComment): PullComment {
  return {
    id,
    body: withoutHtmlComments(body),
    createdAt: new Date(createdAt).toISOString(),
    author: author && { name: author.login, image: author.avatarUrl },
  };
}

function remarksOf({ comments, reviews }: GithubPull): PullRemark[] {
  const given = reviews.nodes
    // One that isn't sent yet is only for whoever writes it.
    .filter(({ state, body }) => state !== "PENDING" && (state !== "COMMENTED" || body !== ""))
    .map((review) => ({ ...toComment(review), verdict: VERDICTS[review.state] ?? null }));
  const said = comments.nodes.map((comment) => ({ ...toComment(comment), verdict: null }));
  return [...given, ...said].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

function toThread(thread: GithubPull["reviewThreads"]["nodes"][number]): PullThread {
  let side: PullThread["side"] = "new";
  if (thread.diffSide === "LEFT") {
    side = "old";
  }
  let { line } = thread;
  if (thread.isOutdated) {
    line = null;
  }
  return {
    id: thread.id,
    path: thread.path,
    side,
    line,
    resolved: thread.isResolved,
    canResolve: thread.viewerCanResolve || thread.viewerCanUnresolve,
    comments: thread.comments.nodes.map(toComment),
  };
}

// The one the person used last comes first.
function methodsOf(place: GithubPullPlace) {
  const methods: MergeMethod[] = [];
  if (place.mergeCommitAllowed) {
    methods.push("merge");
  }
  if (place.squashMergeAllowed) {
    methods.push("squash");
  }
  if (place.rebaseMergeAllowed) {
    methods.push("rebase");
  }
  const first = place.viewerDefaultMergeMethod.toLowerCase();
  return methods.sort((a, b) => Number(b === first) - Number(a === first));
}

function mergeProblem(place: GithubPullPlace, pull: GithubPull) {
  if (pull.state !== "OPEN") {
    return "It is closed";
  }
  if (!CAN_WRITE.includes(place.viewerPermission ?? "")) {
    return "Your account on GitHub may not merge here";
  }
  if (pull.isDraft) {
    return "It is still a draft";
  }
  return MERGE_PROBLEMS[pull.mergeStateStatus] ?? null;
}

export function pullDetailsFrom(
  place: GithubPullPlace,
  pull: GithubPull,
): Omit<PullDetails, "files" | "hasMoreFiles"> {
  const problem = mergeProblem(place, pull);
  const canReview = pull.state === "OPEN" && !pull.viewerDidAuthor;
  const isOwnBranch = !pull.isCrossRepository && pull.headRefName !== place.defaultBranchRef?.name;
  return {
    body: withoutHtmlComments(pull.body),
    headSha: pull.headRefOid,
    checks: (pull.commits.nodes[0]?.commit.statusCheckRollup?.contexts.nodes ?? []).map(toCheck),
    remarks: remarksOf(pull),
    threads: pull.reviewThreads.nodes.map(toThread),
    canApprove: canReview,
    canRequestChanges: canReview,
    merge: {
      allowed: problem === null,
      problem,
      methods: methodsOf(place),
      // GitHub does it by itself otherwise.
      canDeleteBranch: isOwnBranch && !place.deleteBranchOnMerge,
    },
  };
}
