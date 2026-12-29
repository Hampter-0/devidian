import type {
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
}

export function fakeCodeState(): FakeCodeState {
  return {
    code: { repositories: [], branches: [], pulls: [] },
    commits: [],
    githubApp: null,
    githubRepositories: [],
  };
}

export const fakeGithubApp: GithubApp = {
  name: "Devidian example.com",
  url: "https://github.com/apps/devidian-example-com",
  installUrl: "https://github.com/apps/devidian-example-com/installations/new",
  hearsChanges: true,
};

export function fakeRepository(path: string, changes: Partial<Repository> = {}): Repository {
  return {
    id: crypto.randomUUID(),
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
    state.code.repositories.push(fakeRepository(path, { provider: "gitlab" }));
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
  if (id) {
    return repositoryResponse(state, id, method, body);
  }
  if (/^\/api\/projects\/\w+\/repositories$/.test(url)) {
    connect(state, body as ConnectRepositoryInput);
    return Response.json({}, { status: 201 });
  }
  return undefined;
}
