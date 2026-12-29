import { projectCodeSchema, repositorySchema, type Repository } from "@devidian/shared";
import { eq, repository } from "@devidian/db";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { GITLAB_TOKEN } from "../../testing/fake-gitlab.js";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer, testEnv } from "../../testing/test-server.js";

let server: Awaited<ReturnType<typeof createTestServer>>;
let jane: Awaited<ReturnType<typeof addUser>>;

async function call(method: "GET" | "POST" | "PATCH" | "DELETE", url: string, payload?: object) {
  return server.app.inject({ method, url, headers: { cookie: jane.cookie }, payload });
}

async function start(appUrl = testEnv.APP_URL) {
  server = await createTestServer({}, { ...testEnv, APP_URL: appUrl });
  jane = await addUser(server, "Jane Doe", "member");
  await call("POST", "/api/projects", { name: "Devidian", key: "DEV", color: "#7c5cff" });
}

beforeEach(() => start());
afterEach(() => server.app.close());

const input = {
  provider: "gitlab",
  url: "https://gitlab.example.com/hampter/seeds/-/merge_requests",
  token: GITLAB_TOKEN,
};

async function connect() {
  const response = await call("POST", "/api/projects/DEV/repositories", input);
  expect(response.statusCode).toBe(201);
  return repositorySchema.parse(response.json());
}

async function addTask(title: string) {
  const response = await call("POST", "/api/projects/DEV/tasks", { title });
  return response.json<{ id: string; number: number }>();
}

async function addSection(name: string) {
  const response = await call("POST", "/api/projects/DEV/sections", { name });
  return response.json<{ id: string }>().id;
}

const code = async (url = "/api/projects/DEV/code") =>
  projectCodeSchema.parse((await call("GET", url)).json());

async function task(number: number) {
  const response = await call("GET", `/api/projects/DEV/tasks/${number.toString()}`);
  return response.json<{ task: { sectionId: string | null; completed: boolean } }>().task;
}

const refresh = ({ id }: Repository) =>
  call("POST", `/api/projects/DEV/repositories/${id}/refresh`);

describe("repositories of a project", () => {
  it("shows branches and pull requests, with the tasks they are about", async () => {
    await addTask("Feed the hampter");
    server.gitlab.branches.push("dev-1-feed", "dev-99-nothing");
    server.gitlab.requests.set(4, { branch: "dev-1-feed", title: "Feed it" });

    const made = await connect();
    const { branches, pulls } = await code();

    expect(made).toMatchObject({ path: "hampter/seeds", defaultBranch: "main", problem: null });
    expect(branches.map(({ name, tasks }) => [name, tasks])).toEqual([
      ["dev-1-feed", ["DEV-1"]],
      ["dev-99-nothing", []],
      ["main", []],
    ]);
    expect(pulls).toMatchObject([
      {
        number: 4,
        state: "open",
        checks: "passed",
        tasks: ["DEV-1"],
        author: { name: "Jane Doe" },
      },
    ]);
  });

  it("shows a task only what is about it, and only to people in the project", async () => {
    const feed = await addTask("Feed the hampter");
    await call("PATCH", "/api/projects/DEV/tasks/1", { isPublic: true });
    server.gitlab.requests.set(4, { branch: "dev-1-feed" });
    server.gitlab.requests.set(5, { branch: "other" });
    await connect();

    const mine = await code(`/api/tasks/${feed.id}/code`);
    jane = await addUser(server, "John Doe", "member");
    const theirs = await code(`/api/tasks/${feed.id}/code`);

    expect(mine.pulls.map(({ number }) => number)).toEqual([4]);
    expect(theirs).toEqual({ repositories: [], branches: [], pulls: [] });
    expect((await call("GET", "/api/projects/DEV/code")).statusCode).toBe(404);
  });

  it("never gives the token back, and keeps it encrypted", async () => {
    await connect();

    const [row] = await server.db.select().from(repository);

    expect(row?.token).not.toContain(GITLAB_TOKEN);
    expect((await call("GET", "/api/projects/DEV/code")).body).not.toContain("token");
  });

  it("moves a task along with its branch, pull request and merge", async () => {
    await addTask("Feed the hampter");
    const [doing, review, done] = [
      await addSection("Doing"),
      await addSection("Review"),
      await addSection("Done"),
    ];
    const made = await connect();
    await call("PATCH", `/api/projects/DEV/repositories/${made.id}`, {
      startedSectionId: doing,
      openedSectionId: review,
      mergedSectionId: done,
    });

    server.gitlab.branches.push("dev-1-feed");
    await refresh(made);
    expect((await task(1)).sectionId).toBe(doing);

    server.gitlab.requests.set(4, { branch: "dev-1-feed", draft: true });
    await refresh(made);
    expect((await task(1)).sectionId).toBe(doing);

    server.gitlab.requests.set(4, { branch: "dev-1-feed" });
    await refresh(made);
    expect((await task(1)).sectionId).toBe(review);

    server.gitlab.requests.set(4, { branch: "dev-1-feed", state: "merged" });
    await refresh(made);
    expect(await task(1)).toMatchObject({ sectionId: done, completed: true });
  });

  it("waits with completing a task until its last pull request is merged", async () => {
    await addTask("Feed the hampter");
    const made = await connect();
    server.gitlab.requests.set(4, { branch: "dev-1-feed" });
    server.gitlab.requests.set(5, { branch: "dev-1-water" });
    await refresh(made);

    server.gitlab.requests.set(4, { branch: "dev-1-feed", state: "merged" });
    await refresh(made);
    expect((await task(1)).completed).toBe(false);

    server.gitlab.requests.set(5, { branch: "dev-1-water", state: "merged" });
    await refresh(made);
    expect((await task(1)).completed).toBe(true);
  });

  it("leaves tasks alone for what was there before, and for strangers", async () => {
    await addTask("Feed the hampter");
    await addTask("Clean the wheel");
    const review = await addSection("Review");
    server.gitlab.requests.set(3, { branch: "dev-1-old", state: "merged" });
    const made = await connect();
    await call("PATCH", `/api/projects/DEV/repositories/${made.id}`, { openedSectionId: review });

    server.gitlab.requests.set(2, { branch: "dev-1-older", created: "2020-01-01T00:00:00.000Z" });
    server.gitlab.requests.set(4, { branch: "patch", title: "DEV-2 for you", outside: true });
    await refresh(made);

    expect(await task(1)).toMatchObject({ sectionId: null, completed: false });
    expect((await task(2)).sectionId).toBeNull();
  });

  it("tells what is wrong, and works again with a new token", async () => {
    const made = await connect();
    server.gitlab.down = 401;
    const failed = repositorySchema.parse((await refresh(made)).json());
    expect(failed.problem).toMatch(/access token/);

    server.gitlab.down = null;
    const url = `/api/projects/DEV/repositories/${made.id}`;
    expect((await call("PATCH", url, { token: "wrong" })).statusCode).toBe(409);
    const fixed = await call("PATCH", url, { token: GITLAB_TOKEN });
    expect(repositorySchema.parse(fixed.json()).problem).toBeNull();
  });

  it("refuses the same repository twice, wrong addresses and wrong tokens", async () => {
    await connect();
    const url = "/api/projects/DEV/repositories";

    const twice = await call("POST", url, input);
    const group = await call("POST", url, { ...input, url: "https://gitlab.example.com/hampter" });
    const token = await call("POST", url, { ...input, token: "wrong" });

    expect([twice.statusCode, group.statusCode, token.statusCode]).toEqual([409, 400, 409]);
  });

  it("shows the commits on a branch and forgets a repository", async () => {
    const { id } = await connect();
    const url = `/api/projects/DEV/repositories/${id}`;

    const commits = await call("GET", `${url}/commits?branch=main`);
    const removed = await call("DELETE", url);

    expect(commits.json()).toMatchObject([{ title: "Buy seeds", author: "Jane Doe" }]);
    expect(removed.statusCode).toBe(204);
    expect((await code()).repositories).toEqual([]);
  });

  it("reads those it didn't hear about for a while by itself", async () => {
    const { id } = await connect();
    server.gitlab.branches.push("later");

    await server.services.repoSync.run();
    expect((await code()).branches).toHaveLength(1);

    await server.db
      .update(repository)
      .set({ triedAt: new Date(Date.now() - 3 * 60_000) })
      .where(eq(repository.id, id));
    await server.services.repoSync.run();
    expect((await code()).branches).toHaveLength(2);
  });
});

describe("GitLab telling about changes", () => {
  it("is asked to when it can reach this server, and only believed with the secret", async () => {
    await server.app.close();
    await start("https://devidian.example.org");
    const { id } = await connect();
    const hook = server.gitlab.asked.find(({ method }) => method === "POST");
    const { url, token } = JSON.parse(hook?.body ?? "{}") as { url: string; token: string };
    expect(url).toBe(`https://devidian.example.org/api/repo-events/gitlab/${id}`);
    server.gitlab.branches.push("later");

    const tell = (secret: string) =>
      server.app.inject({
        method: "POST",
        url: new URL(url).pathname,
        headers: { "x-gitlab-token": secret },
        payload: { object_kind: "push" },
      });

    expect((await tell("wrong")).statusCode).toBe(401);
    await server.services.repoSync.run();
    expect((await code()).branches).toHaveLength(1);

    expect((await tell(token)).statusCode).toBe(204);
    await server.services.repoSync.run();
    expect((await code()).branches).toHaveLength(2);
  });
});
