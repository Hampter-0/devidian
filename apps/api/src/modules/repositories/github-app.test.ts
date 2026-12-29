import { createHmac, createVerify, generateKeyPairSync } from "node:crypto";
import { account, githubApp } from "@devidian/db";
import { githubManifestSchema, projectCodeSchema, type Repository } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeGithubApp, GITHUB_HOOK_SECRET } from "../../testing/fake-github-app.js";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer, testEnv } from "../../testing/test-server.js";
import { appToken } from "./github-client.js";
import { isReachable } from "./reachable.js";

type Someone = Awaited<ReturnType<typeof addUser>>;

let server: Awaited<ReturnType<typeof createTestServer>>;
let github: ReturnType<typeof fakeGithubApp>;
let jane: Someone;
let john: Someone;

const call = (
  who: Someone,
  method: "GET" | "POST" | "PUT" | "DELETE",
  url: string,
  body?: object,
) => server.app.inject({ method, url, headers: { cookie: who.cookie }, payload: body });

beforeEach(async () => {
  github = fakeGithubApp();
  server = await createTestServer({}, { ...testEnv, APP_URL: "https://devidian.example.org" });
  jane = await addUser(server, "Jane Doe", "owner");
  john = await addUser(server, "John Doe", "member");
  await call(jane, "POST", "/api/projects", { name: "Devidian", key: "DEV", color: "#7c5cff" });
  const access = { memberIds: [jane.id, john.id], teamIds: [] };
  await call(jane, "PUT", "/api/projects/DEV/access", access);
});
afterEach(async () => {
  await server.app.close();
  vi.restoreAllMocks();
});

async function makeApp() {
  const response = await call(jane, "POST", "/api/github-app/manifest", {});
  const { action, manifest } = githubManifestSchema.parse(response.json());
  const state = new URL(action).searchParams.get("state") ?? "";
  return { state, manifest: JSON.parse(manifest) as Record<string, unknown> };
}

const finish = (who: Someone, code: string, state: string) =>
  call(who, "GET", `/api/github-app/made?${new URLSearchParams({ code, state }).toString()}`);

async function connect() {
  const { state } = await makeApp();
  await finish(jane, "good", state);
  const input = { provider: "github", externalId: "R_seeds" };
  const response = await call(jane, "POST", "/api/projects/DEV/repositories", input);
  expect(response.statusCode).toBe(201);
  return response.json<Repository>();
}

describe("connecting GitHub", () => {
  it("asks for an app that knows where this server is", async () => {
    const { manifest } = await makeApp();
    const forTeam = await call(jane, "POST", "/api/github-app/manifest", {
      organization: "hampter-inc",
    });

    expect(manifest).toMatchObject({
      name: "Devidian devidian.example.org",
      redirect_url: "https://devidian.example.org/api/github-app/made",
      public: false,
      hook_attributes: { url: "https://devidian.example.org/api/repo-events/github" },
    });
    expect(forTeam.json<{ action: string }>().action).toMatch(
      /^https:\/\/github\.com\/organizations\/hampter-inc\/settings\/apps\/new\?state=/,
    );
  });

  it("keeps the app encrypted, and goes on to choose repositories", async () => {
    const { state } = await makeApp();

    const response = await finish(jane, "good", state);
    const [row] = await server.db.select().from(githubApp);
    const shown = await call(jane, "GET", "/api/github-app");

    expect(response.headers.location).toBe(
      "https://github.com/apps/devidian-hampter/installations/new",
    );
    expect(row?.privateKey).not.toContain("PRIVATE KEY");
    expect(row?.clientSecret).not.toContain("hampter");
    expect(shown.json()).toMatchObject({ app: { name: "Devidian hampter", hearsChanges: true } });
    expect(shown.body).not.toContain("ecret");
  });

  it("doesn't take an app nobody asked for", async () => {
    const response = await finish(jane, "good", "made-up");

    expect(response.headers.location).toBe("/settings/integrations?github=failed");
    expect(github.asked).toEqual([]);
  });

  it("is for owners and admins", async () => {
    const answers = await Promise.all([
      call(john, "POST", "/api/github-app/manifest", {}),
      call(john, "GET", "/api/github-app/repositories"),
      call(john, "DELETE", "/api/github-app"),
      call(john, "POST", "/api/projects/DEV/repositories", {
        provider: "github",
        externalId: "R_seeds",
      }),
    ]);

    expect(answers.map(({ statusCode }) => statusCode)).toEqual([403, 403, 403, 403]);
  });

  it("goes together with the repositories of projects when it is disconnected", async () => {
    await connect();

    await call(jane, "DELETE", "/api/github-app");

    const code = await call(john, "GET", "/api/projects/DEV/code");
    expect(code.json()).toEqual({ repositories: [], branches: [], pulls: [] });
  });
});

describe("a repository on GitHub", () => {
  it("shows what is in it to everyone in the project", async () => {
    github.pulls = [{ number: 4, branch: "feed", state: "OPEN", by: 1 }];
    const { id } = await connect();

    const code = projectCodeSchema.parse(
      (await call(john, "GET", "/api/projects/DEV/code")).json(),
    );
    const commits = await call(
      john,
      "GET",
      `/api/projects/DEV/repositories/${id}/commits?branch=main`,
    );

    expect(code.branches).toMatchObject([{ name: "main", checks: "passed" }]);
    expect(code.pulls).toMatchObject([{ number: 4, checks: "running", review: "needed" }]);
    expect(commits.json()).toMatchObject([{ sha: "a1b2c3" }]);
  });

  it("reads again after GitHub said something changed, in the name of who did it", async () => {
    await call(jane, "POST", "/api/projects/DEV/tasks", { title: "Feed the hampter" });
    await connect();
    await server.db
      .insert(account)
      .values({ accountId: "77", providerId: "github", userId: john.id });
    github.pulls = [{ number: 4, branch: "dev-1-feed", state: "MERGED", by: 77 }];
    const payload = JSON.stringify({ repository: { node_id: "R_seeds" } });
    const sign = (secret: string) =>
      `sha256=${createHmac("sha256", secret).update(payload).digest("hex")}`;
    const tell = (signature: string) =>
      server.app.inject({
        method: "POST",
        url: "/api/repo-events/github",
        headers: { "content-type": "application/json", "x-hub-signature-256": signature },
        payload,
      });

    expect((await tell(sign("wrong"))).statusCode).toBe(401);
    await server.services.repoSync.run();
    const before = await call(john, "GET", "/api/projects/DEV/code");
    expect(before.json<{ pulls: unknown[] }>().pulls).toEqual([]);

    expect((await tell(sign(GITHUB_HOOK_SECRET))).statusCode).toBe(204);
    await server.services.repoSync.run();
    const { task } = (await call(jane, "GET", "/api/projects/DEV/tasks/1")).json<{
      task: { id: string; completed: boolean };
    }>();
    const stories = (await call(jane, "GET", `/api/tasks/${task.id}/stories`)).json<
      { kind: string; text: string; author: { name: string } | null }[]
    >();

    expect(task.completed).toBe(true);
    expect(stories).toMatchObject([
      { kind: "pull_merged", text: "#4 Change 4", author: null },
      { kind: "completed", author: { name: "John Doe" } },
    ]);
  });
});

it("signs what it asks as the app with its key", () => {
  const pair = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pem = pair.privateKey.export({ type: "pkcs1", format: "pem" }).toString();

  const token = appToken({ clientId: "Iv1.hampter", privateKey: pem }, 1_000_000_000);
  const [header = "", claims = "", signature = ""] = token.split(".");

  expect(JSON.parse(Buffer.from(claims, "base64url").toString())).toEqual({
    iss: "Iv1.hampter",
    iat: 999_940,
    exp: 1_000_540,
  });
  const verify = createVerify("RSA-SHA256").update(`${header}.${claims}`);
  expect(verify.verify(pair.publicKey, signature, "base64url")).toBe(true);
});

it("knows when the internet can reach this server", () => {
  const reached = ["https://devidian.example.org", "https://203.1.2.3"];
  const not = ["http://devidian.example.org", "https://localhost", "https://box.lan"];

  expect(reached.map(isReachable)).toEqual([true, true]);
  expect([...not, "https://192.168.1.2"].map(isReachable)).toEqual([false, false, false, false]);
});
