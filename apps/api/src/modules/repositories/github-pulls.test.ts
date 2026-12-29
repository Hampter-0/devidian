import { codeAccount } from "@devidian/db";
import { goOnSchema, pullPageSchema, type Repository } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeGithubApp } from "../../testing/fake-github-app.js";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer, testEnv } from "../../testing/test-server.js";

type Someone = Awaited<ReturnType<typeof addUser>>;

let server: Awaited<ReturnType<typeof createTestServer>>;
let github: ReturnType<typeof fakeGithubApp>;
let jane: Someone;
let john: Someone;
let repository: string;

const call = (
  who: Someone,
  method: "GET" | "POST" | "PUT" | "DELETE",
  url: string,
  body?: object,
) => server.app.inject({ method, url, headers: { cookie: who.cookie }, payload: body });

beforeEach(async () => {
  github = fakeGithubApp();
  github.pulls = [{ number: 4, branch: "dev-1-feed", state: "OPEN", by: 1 }];
  server = await createTestServer({}, { ...testEnv, APP_URL: "https://devidian.example.org" });
  jane = await addUser(server, "Jane Doe", "owner");
  john = await addUser(server, "John Doe", "member");
  await call(jane, "POST", "/api/projects", { name: "Devidian", key: "DEV", color: "#7c5cff" });
  await call(jane, "POST", "/api/projects/DEV/tasks", { title: "Feed the hampter" });
  const access = { memberIds: [jane.id, john.id], teamIds: [] };
  await call(jane, "PUT", "/api/projects/DEV/access", access);
  const made = await call(jane, "POST", "/api/github-app/manifest", {});
  const { action } = made.json<{ action: string }>();
  const state = new URL(action).searchParams.get("state") ?? "";
  const query = new URLSearchParams({ code: "good", state }).toString();
  await call(jane, "GET", `/api/github-app/made?${query}`);
  const connected = await call(jane, "POST", "/api/projects/DEV/repositories", {
    provider: "github",
    externalId: "R_seeds",
  });
  repository = `/api/projects/DEV/repositories/${connected.json<Repository>().id}`;
});
afterEach(async () => {
  await server.app.close();
  vi.restoreAllMocks();
});

async function startConnecting(who: Someone) {
  const next = "/projects/DEV/code";
  const response = await call(who, "POST", "/api/code-accounts/github", { next });
  return new URL(goOnSchema.parse(response.json()).url);
}

const comeBack = (who: Someone, code: string, state: string) =>
  call(
    who,
    "GET",
    `/api/github-account/callback?${new URLSearchParams({ code, state }).toString()}`,
  );

async function connectJohn() {
  const url = await startConnecting(john);
  return comeBack(john, "good", url.searchParams.get("state") ?? "");
}

const page = async (who: Someone) =>
  pullPageSchema.parse((await call(who, "GET", `${repository}/pulls/4`)).json());

describe("an account on GitHub", () => {
  it("is connected by going to GitHub and back", async () => {
    const url = await startConnecting(john);
    const back = await comeBack(john, "good", url.searchParams.get("state") ?? "");
    const accounts = await call(john, "GET", "/api/code-accounts");
    const [row] = await server.db.select().from(codeAccount);

    expect(url.origin + url.pathname).toBe("https://github.com/login/oauth/authorize");
    expect(url.searchParams.get("redirect_uri")).toBe(
      "https://devidian.example.org/api/github-account/callback",
    );
    expect(back.headers.location).toBe("/projects/DEV/code");
    expect(accounts.json()).toMatchObject([{ name: "john-doe", provider: "github" }]);
    expect(accounts.body).not.toContain("ghu_");
    expect(row?.token).not.toContain("ghu_");
    expect(row?.refreshToken).not.toContain("refresh");
  });

  it("isn't connected with a link meant for someone else, or a wrong code", async () => {
    const state = (await startConnecting(jane)).searchParams.get("state") ?? "";

    const answers = [
      await comeBack(john, "good", state),
      await comeBack(jane, "wrong", state),
      await call(john, "GET", "/api/github-account/callback?error=access_denied"),
    ];

    const failed = "/settings/account?github=failed";
    expect(answers.map(({ headers }) => headers.location)).toEqual([failed, failed, failed]);
    expect(await server.db.select().from(codeAccount)).toEqual([]);
  });

  it("gets a new token when the old one runs out, once for everything at a time", async () => {
    github.person.expiresIn = 60;
    await connectJohn();
    github.person.expiresIn = 28_800;

    const pages = await Promise.all([page(john), page(john)]);

    expect(github.person.token).toBe("ghu_2");
    expect(pages.every(({ details }) => details !== null)).toBe(true);
  });

  it("has to be connected again when GitHub doesn't take it anymore", async () => {
    await connectJohn();
    github.person.token = "ghu_9";

    const comment = await call(john, "POST", `${repository}/pulls/4/comments`, { body: "Hi" });

    expect((await page(john)).details).toBeNull();
    expect(comment.statusCode).toBe(403);
  });

  it("can be disconnected, by its owner only", async () => {
    await connectJohn();
    const [row] = await server.db.select().from(codeAccount);
    const url = `/api/code-accounts/${row?.id ?? ""}`;

    expect((await call(jane, "DELETE", url)).statusCode).toBe(404);
    expect((await call(john, "DELETE", url)).statusCode).toBe(204);
  });
});

describe("a pull request on GitHub", () => {
  it("only shows its changes to someone with an account there", async () => {
    await connectJohn();

    expect((await page(jane)).details).toBeNull();
    const { details, pull } = await page(john);

    expect(pull.title).toBe("Change 4");
    expect(details).toMatchObject({
      body: "Feeds it twice a day",
      headSha: "a1b2c3",
      checks: [
        { name: "test", state: "passed" },
        { name: "deploy", state: "running" },
      ],
      remarks: [
        { id: "R_1", verdict: "approved" },
        { id: "C_1", body: "Nice", verdict: null },
      ],
      threads: [{ id: "T_1", path: "feed.ts", side: "new", line: 2, canResolve: true }],
      files: [
        { path: "feed.ts", change: "changed" },
        { path: "hampter.png", change: "added", patch: null },
      ],
      canApprove: true,
      merge: {
        allowed: true,
        problem: null,
        methods: ["squash", "merge"],
        canDeleteBranch: true,
      },
    });
  });

  it("says why it can't be merged", async () => {
    await connectJohn();
    github.person.pull.mergeStateStatus = "DIRTY";
    const conflicts = await page(john);
    github.person.permission = "READ";
    const reader = await page(john);

    expect(conflicts.details?.merge).toMatchObject({ allowed: false });
    expect(conflicts.details?.merge.problem).toContain("conflicts");
    expect(reader.details?.merge.problem).toBe("Your account on GitHub may not merge here");
  });

  it("is reviewed with comments on its lines", async () => {
    await connectJohn();

    const response = await call(john, "POST", `${repository}/pulls/4/reviews`, {
      verdict: "request_changes",
      headSha: "a1b2c3",
      body: "Not yet",
      comments: [{ path: "feed.ts", side: "old", line: 2, body: "Seeds were fine" }],
    });

    expect(response.statusCode).toBe(200);
    expect(github.person.asked.at(-1)).toEqual({
      method: "POST",
      path: "/repos/hampter/seeds/pulls/4/reviews",
      body: {
        commit_id: "a1b2c3",
        event: "REQUEST_CHANGES",
        body: "Not yet",
        comments: [{ path: "feed.ts", side: "LEFT", line: 2, body: "Seeds were fine" }],
      },
    });
  });

  it("passes on what GitHub has against it", async () => {
    await connectJohn();
    github.person.refusal = {
      status: 422,
      body: { message: "Unprocessable", errors: ["Can not approve your own pull request"] },
    };

    const response = await call(john, "POST", `${repository}/pulls/4/reviews`, {
      verdict: "approve",
      headSha: "a1b2c3",
      body: "",
      comments: [],
    });

    expect(response.statusCode).toBe(409);
    expect(response.json<{ message: string }>().message).toBe(
      "GitHub says: Unprocessable: Can not approve your own pull request",
    );
  });

  it("is merged as John, which completes its task", async () => {
    await connectJohn();
    github.pulls = [{ number: 4, branch: "dev-1-feed", state: "MERGED", by: 77 }];
    const input = { method: "squash", headSha: "a1b2c3", deletesBranch: true };

    const response = await call(john, "POST", `${repository}/pulls/4/merge`, input);
    const { task } = (await call(jane, "GET", "/api/projects/DEV/tasks/1")).json<{
      task: { id: string; completed: boolean };
    }>();
    const stories = (await call(jane, "GET", `/api/tasks/${task.id}/stories`)).json<
      { kind: string; author: { name: string } | null }[]
    >();

    expect(response.statusCode).toBe(200);
    expect(github.person.asked.slice(-2)).toEqual([
      {
        method: "PUT",
        path: "/repos/hampter/seeds/pulls/4/merge",
        body: { merge_method: "squash", sha: "a1b2c3" },
      },
      { method: "DELETE", path: "/repos/hampter/seeds/git/refs/heads/dev-1-feed", body: null },
    ]);
    expect(task.completed).toBe(true);
    expect(stories.at(-1)).toMatchObject({ kind: "completed", author: { name: "John Doe" } });
  });

  it("isn't merged when it changed since, and leaves a branch of the same name alone", async () => {
    await connectJohn();
    github.person.from = 8;
    const merge = (headSha: string) =>
      call(john, "POST", `${repository}/pulls/4/merge`, {
        method: "merge",
        headSha,
        deletesBranch: true,
      });

    const older = await merge("000");
    const fromCopy = await merge("a1b2c3");

    expect(older.json<{ message: string }>().message).toContain("newer commits");
    expect(fromCopy.statusCode).toBe(200);
    expect(github.person.asked.filter(({ method }) => method === "DELETE")).toEqual([]);
  });
});

it("makes a branch on GitHub for a task", async () => {
  await connectJohn();
  const input = { name: "dev-1-water", from: "main" };

  const refused = await call(jane, "POST", `${repository}/branches`, input);
  const wrong = await call(john, "POST", `${repository}/branches`, { ...input, name: "a b" });
  const made = await call(john, "POST", `${repository}/branches`, input);

  expect([refused.statusCode, wrong.statusCode, made.statusCode]).toEqual([403, 400, 201]);
  expect(made.json()).toEqual({
    name: "dev-1-water",
    url: "https://github.com/hampter/seeds/tree/dev-1-water",
  });
  expect(github.person.asked.at(-1)?.body).toEqual({ ref: "refs/heads/dev-1-water", sha: "f00" });
});

it("keeps strangers to the project out", async () => {
  const jack = await addUser(server, "Jack Doe", "member");

  const answers = await Promise.all([
    call(jack, "GET", `${repository}/pulls/4`),
    call(jack, "POST", `${repository}/pulls/4/comments`, { body: "Hi" }),
    call(jack, "POST", `${repository}/branches`, { name: "a", from: "main" }),
    call(john, "GET", `${repository}/pulls/5`),
  ]);

  expect(answers.map(({ statusCode }) => statusCode)).toEqual([404, 404, 404, 404]);
});
