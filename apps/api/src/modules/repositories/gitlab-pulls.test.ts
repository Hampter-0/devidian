import { pullPageSchema, type Repository } from "@devidian/shared";
import { afterEach, beforeEach, expect, it } from "vitest";
import { GITLAB_TOKEN } from "../../testing/fake-gitlab.js";
import { JOHNS_TOKEN } from "../../testing/fake-gitlab-person.js";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

let server: Awaited<ReturnType<typeof createTestServer>>;
let john: Awaited<ReturnType<typeof addUser>>;
let repositoryId: string;

const call = (method: "GET" | "POST", url: string, body?: object) =>
  server.app.inject({ method, url, headers: { cookie: john.cookie }, payload: body });

const pull = (rest = "") => `/api/projects/DEV/repositories/${repositoryId}/pulls/4${rest}`;

const connect = (token: string) =>
  call("POST", "/api/code-accounts/gitlab", { repositoryId, token });

// What was sent to GitLab to change something there.
const changes = () =>
  server.gitlab.asked
    .filter(({ method }) => method !== "GET")
    .map(({ method, url, body = "null" }) => ({
      method,
      path: new URL(url).pathname.replace("/api/v4/projects/7", ""),
      body: JSON.parse(body) as unknown,
    }));

beforeEach(async () => {
  server = await createTestServer();
  john = await addUser(server, "John Doe", "member");
  await call("POST", "/api/projects", { name: "Devidian", key: "DEV", color: "#7c5cff" });
  server.gitlab.requests.set(4, { branch: "dev-1-feed" });
  const connected = await call("POST", "/api/projects/DEV/repositories", {
    provider: "gitlab",
    url: "https://gitlab.example.com/hampter/seeds",
    token: GITLAB_TOKEN,
  });
  repositoryId = connected.json<Repository>().id;
});
afterEach(async () => {
  await server.app.close();
});

it("shows a merge request to someone with a token of their own", async () => {
  const before = pullPageSchema.parse((await call("GET", pull())).json());
  const wrong = await connect("glpat-wrong");
  await connect(JOHNS_TOKEN);
  const { details, repository } = pullPageSchema.parse((await call("GET", pull())).json());

  expect(before.details).toBeNull();
  expect(wrong.statusCode).toBe(409);
  expect(repository.host).toBe("https://gitlab.example.com");
  expect(details).toMatchObject({
    checks: [{ name: "test", state: "failed" }],
    remarks: [
      { body: "Nice", verdict: null },
      { verdict: "approved", author: { name: "John Doe" } },
    ],
    // It is about a line that changed since.
    threads: [{ id: "d2", path: "feed.ts", line: null, canResolve: true }],
    files: [{ path: "feed.ts", additions: 1, deletions: 1 }],
    canApprove: true,
    canRequestChanges: false,
    merge: { allowed: true, methods: ["squash", "merge"], canDeleteBranch: true },
  });
});

it("approves it with a comment on a line", async () => {
  await connect(JOHNS_TOKEN);
  const review = { verdict: "approve", headSha: "a1b2c3", body: "Good" };
  const comment = { path: "feed.ts", side: "new", line: 1, body: "Bigger bowl" };

  const missing = await call("POST", pull("/reviews"), {
    ...review,
    comments: [{ ...comment, line: 40 }],
  });
  expect(missing.statusCode).toBe(409);
  expect(changes()).toEqual([]);
  await call("POST", pull("/reviews"), { ...review, comments: [comment] });

  expect(changes()).toEqual([
    {
      method: "POST",
      path: "/merge_requests/4/discussions",
      body: {
        body: "Bigger bowl",
        position: {
          position_type: "text",
          base_sha: "b",
          head_sha: "a1b2c3",
          start_sha: "s",
          new_path: "feed.ts",
          old_path: "feed.ts",
          new_line: 1,
          old_line: 1,
        },
      },
    },
    { method: "POST", path: "/merge_requests/4/notes", body: { body: "Good" } },
    { method: "POST", path: "/merge_requests/4/approve", body: { sha: "a1b2c3" } },
  ]);
});

it("answers, resolves, merges and makes a branch", async () => {
  await connect(JOHNS_TOKEN);

  await call("POST", pull("/replies"), { threadId: "d2", body: "Because" });
  await call("POST", pull("/threads"), { threadId: "d2", resolved: true });
  await call("POST", pull("/merge"), { method: "squash", headSha: "a1b2c3", deletesBranch: true });
  const branches = `/api/projects/DEV/repositories/${repositoryId}/branches`;
  const branch = await call("POST", branches, { name: "dev-1-water", from: "main" });

  expect(branch.json<{ name: string }>().name).toBe("dev-1-water");
  expect(changes()).toEqual([
    { method: "POST", path: "/merge_requests/4/discussions/d2/notes", body: { body: "Because" } },
    { method: "PUT", path: "/merge_requests/4/discussions/d2", body: { resolved: true } },
    {
      method: "PUT",
      path: "/merge_requests/4/merge",
      body: { sha: "a1b2c3", squash: true, should_remove_source_branch: true },
    },
    {
      method: "POST",
      path: "/repository/branches",
      body: { branch: "dev-1-water", ref: "main" },
    },
  ]);
});
