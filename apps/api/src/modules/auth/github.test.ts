import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeGitHub } from "../../testing/fake-github.js";
import { createTestServer, testEnv } from "../../testing/test-server.js";
import { createUserWithPassword } from "./auth.service.js";

const jane = { name: "Jane Doe", email: "jane@example.com", password: "correct-horse-battery" };
const env = { ...testEnv, GITHUB_CLIENT_ID: "test-client", GITHUB_CLIENT_SECRET: "test-secret" };

let app: FastifyInstance;

function cookies(setCookie: string | string[] | undefined) {
  return [setCookie ?? []]
    .flat()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
}

async function signInWithGitHub(path = "/api/auth/sign-in/social", cookie = "") {
  const start = await app.inject({
    method: "POST",
    url: path,
    headers: { cookie, origin: env.APP_URL },
    payload: { provider: "github", callbackURL: "/", errorCallbackURL: "/login" },
  });
  const { url } = start.json<{ url: string }>();
  const state = new URL(url).searchParams.get("state") ?? "";
  const stateCookie = cookies(start.headers["set-cookie"]);
  return app.inject({
    method: "GET",
    url: `/api/auth/callback/github?code=test-code&state=${state}`,
    headers: { cookie: [cookie, stateCookie].filter(Boolean).join("; ") },
  });
}

async function signInWithPassword() {
  const response = await app.inject({
    method: "POST",
    url: "/api/auth/sign-in/email",
    payload: { email: jane.email, password: jane.password },
  });
  return cookies(response.headers["set-cookie"]);
}

async function linkedAccounts(cookie: string) {
  const response = await app.inject({
    method: "GET",
    url: "/api/auth/list-accounts",
    headers: { cookie },
  });
  return response.json<{ id: string; providerId: string }[]>();
}

async function linkedProviders(cookie: string) {
  return (await linkedAccounts(cookie)).map((account) => account.providerId);
}

function unlink(cookie: string, accountId: string) {
  return app.inject({
    method: "POST",
    url: "/api/auth/unlink-account",
    headers: { cookie, origin: env.APP_URL },
    payload: { accountId },
  });
}

beforeEach(async () => {
  const server = await createTestServer({}, env);
  app = server.app;
  await createUserWithPassword(server.services.auth, jane);
});

afterEach(async () => {
  vi.restoreAllMocks();
  await app.close();
});

describe("GitHub sign-in", () => {
  it("reports that GitHub is available", async () => {
    const response = await app.inject({ method: "GET", url: "/api/config" });

    expect(response.json<unknown>()).toEqual({ github: true, maxUploadMb: 100 });
  });

  it("signs in an existing user with the same verified email and links GitHub", async () => {
    fakeGitHub({ id: 1, login: "jane", name: "Jane Doe", email: jane.email });

    const callback = await signInWithGitHub();
    const cookie = cookies(callback.headers["set-cookie"]);

    expect(callback.statusCode).toBe(302);
    expect(callback.headers.location).toBe("/");
    expect(await linkedProviders(cookie)).toEqual(expect.arrayContaining(["credential", "github"]));
  });

  it("does not create accounts for unknown GitHub users", async () => {
    fakeGitHub({ id: 2, login: "stranger", name: "John Doe", email: "john@example.com" });

    const callback = await signInWithGitHub();

    expect(callback.headers.location).toMatch(/^\/login\?error=/);
    expect(cookies(callback.headers["set-cookie"])).not.toContain("session_token=");
  });

  it("links a GitHub account with another email from settings, and unlinks it", async () => {
    fakeGitHub({ id: 3, login: "jane-dev", name: "Jane Doe", email: "jane.dev@example.com" });
    const cookie = await signInWithPassword();

    await signInWithGitHub("/api/auth/link-social", cookie);
    const github = (await linkedAccounts(cookie)).find(
      (account) => account.providerId === "github",
    );
    const response = await unlink(cookie, github?.id ?? "");

    expect(github).toBeDefined();
    expect(response.statusCode).toBe(200);
    expect(await linkedProviders(cookie)).toEqual(["credential"]);
  });

  it("refuses to unlink the last sign-in method", async () => {
    const cookie = await signInWithPassword();

    const [password] = await linkedAccounts(cookie);
    const response = await unlink(cookie, password?.id ?? "");

    expect(response.json<{ code: string }>().code).toBe("FAILED_TO_UNLINK_LAST_ACCOUNT");
  });
});
