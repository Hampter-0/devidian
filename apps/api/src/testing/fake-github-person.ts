const AUTHOR = { login: "john-doe", avatarUrl: "https://example.com/john.png" };
const AT = "2026-12-02T10:00:00Z";

interface Asked {
  method: string;
  path: string;
  body: unknown;
}

function pullRequest() {
  const comment = { id: "C_1", body: "Nice <!-- hidden -->", createdAt: AT, author: AUTHOR };
  return {
    body: "Feeds it twice a day",
    headRefOid: "a1b2c3",
    headRefName: "dev-1-feed",
    state: "OPEN",
    isDraft: false,
    isCrossRepository: false,
    viewerDidAuthor: false,
    mergeStateStatus: "CLEAN",
    comments: { nodes: [comment] },
    reviews: {
      nodes: [
        { ...comment, id: "R_1", body: "", state: "APPROVED", createdAt: "2026-12-01T10:00:00Z" },
        { ...comment, id: "R_2", body: "Later", state: "PENDING" },
      ],
    },
    reviewThreads: {
      nodes: [
        {
          id: "T_1",
          path: "feed.ts",
          line: 2,
          diffSide: "RIGHT",
          isResolved: false,
          isOutdated: false,
          viewerCanResolve: true,
          viewerCanUnresolve: false,
          comments: { nodes: [{ ...comment, id: "C_2", body: "Why nuts?" }] },
        },
      ],
    },
    commits: {
      nodes: [
        {
          commit: {
            statusCheckRollup: {
              contexts: {
                nodes: [
                  {
                    __typename: "CheckRun",
                    name: "test",
                    status: "COMPLETED",
                    conclusion: "SUCCESS",
                    detailsUrl: "https://example.com/test",
                  },
                  {
                    __typename: "StatusContext",
                    context: "deploy",
                    state: "PENDING",
                    targetUrl: null,
                  },
                ],
              },
            },
          },
        },
      ],
    },
  };
}

// GitHub as John sees it with an account of his own. Tokens are "ghu_" with a number.
export function fakeGithubPerson() {
  const person = {
    pull: pullRequest(),
    // Where the pull request comes from, by the number of the repository.
    from: 7,
    permission: "WRITE",
    asked: [] as Asked[],
    // The only token that works now.
    token: "ghu_1",
    expiresIn: 28_800,
    refusal: null as { status: number; body: object } | null,
  };

  function signIn(body: { code?: string; refresh_token?: string }) {
    if (body.code !== "good" && body.refresh_token !== `refresh-${person.token}`) {
      return Response.json({ error: "bad_verification_code" });
    }
    if (body.refresh_token) {
      person.token = `ghu_${(Number(person.token.slice(4)) + 1).toString()}`;
    }
    const { token, expiresIn } = person;
    return Response.json({
      access_token: token,
      expires_in: expiresIn,
      refresh_token: `refresh-${token}`,
    });
  }

  function repository() {
    return {
      viewerPermission: person.permission,
      viewerDefaultMergeMethod: "SQUASH",
      mergeCommitAllowed: true,
      squashMergeAllowed: true,
      rebaseMergeAllowed: false,
      deleteBranchOnMerge: false,
      defaultBranchRef: { name: "main" },
      pullRequest: person.pull,
    };
  }

  function answerTo(method: string, path: string) {
    const pull = "/repos/hampter/seeds/pulls/4";
    if (path === "/user") {
      return { id: 77, login: "john-doe" };
    }
    if (path === "/graphql") {
      return { data: { node: repository() } };
    }
    if (path.startsWith(`${pull}/files`)) {
      const patch = "@@ -1,2 +1,2 @@\n const bowl = 1;\n-give(seeds);\n+give(nuts);";
      const file = { filename: "feed.ts", status: "modified", additions: 1, deletions: 1, patch };
      return [file, { ...file, filename: "hampter.png", status: "added", patch: undefined }];
    }
    if (path === pull) {
      return {
        head: { ref: "dev-1-feed", sha: person.pull.headRefOid, repo: { id: person.from } },
        base: { repo: { id: 7, default_branch: "main" } },
      };
    }
    if (method === "GET" && path === "/repos/hampter/seeds/git/ref/heads/main") {
      return { object: { sha: "f00" } };
    }
    return {};
  }

  function answer(url: string, init: RequestInit | undefined) {
    let body: unknown = null;
    if (typeof init?.body === "string") {
      body = JSON.parse(init.body);
    }
    if (url === "https://github.com/login/oauth/access_token") {
      return signIn(body as object);
    }
    const token = new Headers(init?.headers).get("authorization")?.replace("Bearer ", "") ?? "";
    if (!token.startsWith("ghu_")) {
      return undefined;
    }
    if (token !== person.token) {
      return Response.json({ message: "Bad credentials" }, { status: 401 });
    }
    const path = url.slice("https://api.github.com".length);
    const method = init?.method ?? "GET";
    if (method !== "GET") {
      person.asked.push({ method, path, body });
    }
    if (method === "DELETE") {
      return new Response(null, { status: 204 });
    }
    if (person.refusal && method !== "GET" && path !== "/graphql") {
      return Response.json(person.refusal.body, { status: person.refusal.status });
    }
    return Response.json(answerTo(method, path));
  }

  return Object.assign(person, { answer });
}
