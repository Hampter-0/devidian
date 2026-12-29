import type {
  CodeAccount,
  PullDetails,
  ConnectRepositoryInput,
  GithubApp,
  GithubRepository,
  ProjectCode,
  RepoBranch,
  RepoCommit,
  RepoPull,
  Repository,
  UpdateRepositoryInput,
} from "@devidian/shared";

export interface FakeCodeState {
  code: ProjectCode;
  commits: RepoCommit[];
  githubApp: GithubApp | null;
  githubRepositories: GithubRepository[];
  codeAccounts: CodeAccount[];
  // What each pull request has to show, by its number, to someone with an account.
  pullDetails: Record<number, PullDetails>;
}

export function fakeCodeState(): FakeCodeState {
  return {
    code: { repositories: [], branches: [], pulls: [] },
    commits: [],
    githubApp: null,
    githubRepositories: [],
    codeAccounts: [],
    pullDetails: {},
  };
}

export const fakeGithubApp: GithubApp = {
  name: "Devidian example.com",
  url: "https://github.com/apps/devidian-example-com",
  installUrl: "https://github.com/apps/devidian-example-com/installations/new",
  hearsChanges: true,
};

export const fakeCodeAccount: CodeAccount = {
  id: "7b0f7c55-31f5-4a6f-93f5-0f7f0f7f0f7f",
  provider: "github",
  host: "https://github.com",
  name: "john-doe",
};

export function fakeRepository(path: string, changes: Partial<Repository> = {}): Repository {
  return {
    id: crypto.randomUUID(),
    projectKey: "DEV",
    provider: "github",
    path,
    url: `https://github.com/${path}`,
    defaultBranch: "main",
    startedSectionId: null,
    openedSectionId: null,
    mergedSectionId: null,
    completesTasks: true,
    syncedAt: new Date().toISOString(),
    problem: null,
    ...changes,
  };
}

export function fakeBranch(repository: Repository, name: string, tasks: string[] = []): RepoBranch {
  return {
    repositoryId: repository.id,
    name,
    url: `${repository.url}/tree/${name}`,
    checks: null,
    title: `Work on ${name}`,
    author: "John Doe",
    committedAt: new Date().toISOString(),
    tasks,
  };
}

export function fakePull(
  repository: Repository,
  number: number,
  changes: Partial<RepoPull> = {},
): RepoPull {
  return {
    repositoryId: repository.id,
    number,
    title: `Change ${number.toString()}`,
    url: `${repository.url}/pull/${number.toString()}`,
    state: "open",
    branch: "feed",
    target: "main",
    author: { name: "john-doe", image: null },
    checks: "passed",
    review: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    tasks: [],
    ...changes,
  };
}

function connect(state: FakeCodeState, input: ConnectRepositoryInput) {
  if (input.provider === "gitlab") {
    const path = new URL(input.url).pathname.slice(1);
    state.code.repositories.push(fakeRepository(path, { provider: "gitlab", url: input.url }));
    return;
  }
  const found = state.githubRepositories.find((one) => one.externalId === input.externalId);
  state.code.repositories.push(fakeRepository(found?.path ?? ""));
}

function repositoryResponse(state: FakeCodeState, id: string, method: string, body: unknown) {
  if (method === "DELETE") {
    state.code.repositories = state.code.repositories.filter((one) => one.id !== id);
    return new Response(null, { status: 204 });
  }
  const { token: _token, ...changes } = body as UpdateRepositoryInput;
  const found = state.code.repositories.find((one) => one.id === id);
  return Response.json(Object.assign(found ?? {}, changes));
}

function appResponse(state: FakeCodeState, url: string, method: string) {
  if (url === "/api/github-app/repositories") {
    return Response.json(state.githubRepositories);
  }
  if (url === "/api/github-app/manifest") {
    return Response.json({ action: "https://github.com/settings/apps/new", manifest: "{}" });
  }
  if (method === "DELETE") {
    state.githubApp = null;
    state.code.repositories = [];
    return new Response(null, { status: 204 });
  }
  return Response.json({ app: state.githubApp });
}

function accountsResponse(state: FakeCodeState, url: string, method: string) {
  if (method === "DELETE") {
    state.codeAccounts = state.codeAccounts.filter(({ id }) => !url.endsWith(id));
    return new Response(null, { status: 204 });
  }
  if (url.endsWith("/github")) {
    return Response.json({ url: "https://github.com/login/oauth/authorize?state=hampter" });
  }
  if (url.endsWith("/gitlab")) {
    state.codeAccounts.push({ ...fakeCodeAccount, provider: "gitlab", host: "https://gitlab.com" });
    return Response.json({});
  }
  return Response.json(state.codeAccounts);
}

function pullResponse(state: FakeCodeState, id: string, url: string, method: string) {
  if (method === "POST") {
    return Response.json({});
  }
  const number = Number(/pulls\/(\d+)/.exec(url)?.[1]);
  const pull = state.code.pulls.find((one) => one.repositoryId === id && one.number === number);
  const repository = state.code.repositories.find((one) => one.id === id);
  if (!pull || !repository) {
    return Response.json({ message: "Not found" }, { status: 404 });
  }
  const { provider, path } = repository;
  const host = new URL(repository.url).origin;
  let details: PullDetails | null = null;
  if (state.codeAccounts.some((one) => one.host === host)) {
    details = state.pullDetails[number] ?? null;
  }
  return Response.json({ repository: { id, provider, path, host }, pull, details });
}

export function codeResponse(state: FakeCodeState, url: string, method: string, body: unknown) {
  if (/^\/api\/projects\/\w+\/code$/.test(url)) {
    return Response.json(state.code);
  }
  if (/^\/api\/tasks\/[\w-]+\/code$/.test(url)) {
    const isAbout = ({ tasks }: { tasks: string[] }) => tasks.length > 0;
    const { repositories, branches, pulls } = state.code;
    return Response.json({
      repositories,
      branches: branches.filter(isAbout),
      pulls: pulls.filter(isAbout),
    });
  }
  if (url.startsWith("/api/code-accounts")) {
    return accountsResponse(state, url, method);
  }
  if (url.startsWith("/api/github-app")) {
    return appResponse(state, url, method);
  }
  const [, id, action] =
    /^\/api\/projects\/\w+\/repositories(?:\/([\w-]+))?(?:\/(\w+))?/.exec(url) ?? [];
  if (action === "commits") {
    return Response.json(state.commits);
  }
  if (action === "refresh") {
    return Response.json({});
  }
  if (action === "branches") {
    const { name } = body as { name: string };
    return Response.json({ name, url: `https://github.com/hampter/seeds/tree/${name}` });
  }
  if (id && action === "pulls") {
    return pullResponse(state, id, url, method);
  }
  if (id) {
    return repositoryResponse(state, id, method, body);
  }
  if (/^\/api\/projects\/\w+\/repositories$/.test(url)) {
    connect(state, body as ConnectRepositoryInput);
    return Response.json({}, { status: 201 });
  }
  return undefined;
}

export function fakePullDetails(changes: Partial<PullDetails> = {}): PullDetails {
  return {
    body: "Feeds it twice a day",
    headSha: "a1b2c3",
    checks: [{ name: "test", state: "passed", url: null }],
    remarks: [],
    threads: [],
    files: [
      {
        path: "feed.ts",
        oldPath: null,
        change: "changed",
        additions: 1,
        deletions: 1,
        patch: "@@ -1,2 +1,2 @@\n const bowl = 1;\n-give(seeds);\n+give(nuts);",
      },
    ],
    hasMoreFiles: false,
    canApprove: true,
    canRequestChanges: true,
    merge: { allowed: true, problem: null, methods: ["squash", "merge"], canDeleteBranch: true },
    ...changes,
  };
}
