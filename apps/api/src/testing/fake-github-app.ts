import { generateKeyPairSync } from "node:crypto";
import { vi } from "vitest";
import { fakeGithubPerson } from "./fake-github-person.js";

const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
export const GITHUB_HOOK_SECRET = "hook-hampter";
const NOW = () => new Date().toISOString();

function commit(name: string) {
  return {
    messageHeadline: `Work on ${name}`,
    url: "https://github.com/hampter/seeds/commit/a1b2c3",
    oid: "a1b2c3",
    committedDate: "2026-12-01T10:00:00Z",
    author: { name: "Jane Doe" },
    statusCheckRollup: { state: "SUCCESS" },
  };
}

export interface FakePull {
  number: number;
  branch: string;
  state: "OPEN" | "MERGED";
  // The number of the account that opened and merged it.
  by: number;
}

function toNode({ number, branch, state, by }: FakePull) {
  let mergedAt: string | null = null;
  if (state === "MERGED") {
    mergedAt = NOW();
  }
  return {
    number,
    title: `Change ${number.toString()}`,
    url: `https://github.com/hampter/seeds/pull/${number.toString()}`,
    state,
    isDraft: false,
    isCrossRepository: false,
    headRefName: branch,
    baseRefName: "main",
    reviewDecision: "REVIEW_REQUIRED",
    createdAt: NOW(),
    updatedAt: NOW(),
    mergedAt,
    author: { login: "john-doe", avatarUrl: "https://example.com/john.png", databaseId: by },
    mergedBy: { databaseId: by },
    commits: { nodes: [{ commit: { statusCheckRollup: { state: "PENDING" } } }] },
  };
}

// GitHub as an app sees it. Everything but its API goes to the real fetch.
export function fakeGithubApp() {
  const github = {
    branches: ["main"],
    pulls: [] as FakePull[],
    asked: [] as string[],
    person: fakeGithubPerson(),
  };

  function repositoryNode() {
    return {
      nameWithOwner: "hampter/seeds",
      url: "https://github.com/hampter/seeds",
      defaultBranchRef: { name: "main" },
      refs: { nodes: github.branches.map((name) => ({ name, target: commit(name) })) },
      pullRequests: { nodes: github.pulls.map(toNode) },
      ref: { target: { history: { nodes: [commit("seeds")] } } },
    };
  }

  function answerTo(path: string) {
    if (path === "/app-manifests/good/conversions") {
      return {
        id: 9,
        slug: "devidian-hampter",
        name: "Devidian hampter",
        html_url: "https://github.com/apps/devidian-hampter",
        client_id: "Iv1.hampter",
        client_secret: "secret-hampter",
        pem: privateKey.export({ type: "pkcs1", format: "pem" }),
        webhook_secret: GITHUB_HOOK_SECRET,
      };
    }
    if (path.startsWith("/app/installations?")) {
      return [{ id: 31, suspended_at: null }];
    }
    if (path === "/app/installations/31/access_tokens") {
      return { token: "ghs_hampter", expires_at: new Date(Date.now() + 3_600_000).toISOString() };
    }
    if (path.startsWith("/installation/repositories?")) {
      const one = {
        node_id: "R_seeds",
        full_name: "hampter/seeds",
        private: true,
        html_url: "https://github.com/hampter/seeds",
        default_branch: "main",
      };
      return { repositories: [one] };
    }
    if (path === "/graphql") {
      return { data: { node: repositoryNode() } };
    }
    return undefined;
  }

  const realFetch = globalThis.fetch;
  vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
    const { url } = new Request(input);
    const asPerson = github.person.answer(url, init);
    if (asPerson) {
      return Promise.resolve(asPerson);
    }
    if (!url.startsWith("https://api.github.com/")) {
      return realFetch(input, init);
    }
    const path = url.slice("https://api.github.com".length);
    github.asked.push(path);
    const answer = answerTo(path);
    if (!answer) {
      return Promise.resolve(new Response(null, { status: 404 }));
    }
    return Promise.resolve(Response.json(answer));
  });
  return github;
}
