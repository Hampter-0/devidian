import { workspace } from "@devidian/db";
import type { Invite, InvitePreview } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeGitHub } from "../../testing/fake-github.js";
import { addUser, cookieHeader, PASSWORD, signIn } from "../../testing/members-fixture.js";
import { createTestServer, testEnv } from "../../testing/test-server.js";
import { createEmailLimit } from "./email-limit.js";

const env = { ...testEnv, GITHUB_CLIENT_ID: "test-client", GITHUB_CLIENT_SECRET: "test-secret" };
const jack = "jack.doe@example.com";

let server: Awaited<ReturnType<typeof createTestServer>>;
let jane: Awaited<ReturnType<typeof addUser>>;

const set = (open: boolean, domains: string[] = [], cookie = jane.cookie) =>
  server.app.inject({
    method: "PUT",
    url: "/api/registration",
    headers: { cookie },
    payload: { open, domains },
  });

const register = (email: string) =>
  server.app.inject({ method: "POST", url: "/api/registration", payload: { email } });

const tokenIn = (body: string | undefined) => /\/join\/([\w-]+)/.exec(body ?? "")?.[1] ?? "";

const join = (token: string, email: string) =>
  server.app.inject({
    method: "POST",
    url: `/api/join/${token}`,
    payload: { name: "Jack Doe", email, password: PASSWORD, confirmPassword: PASSWORD },
  });

async function continueWithGitHub() {
  const start = await server.app.inject({
    method: "POST",
    url: "/api/auth/sign-in/social",
    headers: { origin: env.APP_URL },
    payload: { provider: "github", callbackURL: "/", errorCallbackURL: "/x", requestSignUp: true },
  });
  const state = new URL(start.json<{ url: string }>().url).searchParams.get("state") ?? "";
  return server.app.inject({
    method: "GET",
    url: `/api/auth/callback/github?code=test-code&state=${state}`,
    headers: { cookie: cookieHeader(start.headers["set-cookie"]) },
  });
}

const roleOf = async (email: string) =>
  (await server.services.members.list()).find((one) => one.email === email)?.role;

beforeEach(async () => {
  server = await createTestServer({}, env);
  await server.db.insert(workspace).values({ name: "Hampter Inc" });
  jane = await addUser(server, "Jane Doe", "admin");
});
afterEach(async () => {
  vi.restoreAllMocks();
  await server.app.close();
});

describe("registration", () => {
  it("is closed until an admin opens it", async () => {
    const john = await addUser(server, "John Doe", "member");

    expect((await register(jack)).statusCode).toBe(403);
    expect((await set(true, [], john.cookie)).statusCode).toBe(403);
    expect((await set(true, ["not a domain"])).statusCode).toBe(400);
    expect((await set(true)).json()).toEqual({ open: true, domains: [] });
    expect((await register(jack)).statusCode).toBe(202);
  });

  it("makes an account once the address is confirmed", async () => {
    await set(true, ["example.com"]);
    await register(jack);
    const [email] = server.emails;
    const token = tokenIn(email?.text);
    const preview = await server.app.inject({ method: "GET", url: `/api/join/${token}` });

    // The form can't change the address that was confirmed.
    const joined = await join(token, "someone.else@example.org");

    expect(email?.to).toBe(jack);
    expect(preview.json<InvitePreview>()).toMatchObject({ email: jack, selfRegistered: true });
    expect(joined.statusCode).toBe(201);
    expect(await roleOf(jack)).toBe("member");
    expect(await signIn(server.app, jack)).not.toBe("");
    expect((await join(token, jack)).statusCode).toBe(404);
  });

  it("refuses other domains", async () => {
    await set(true, ["example.com"]);

    expect((await register("jack@example.org")).statusCode).toBe(403);
    expect(server.emails).toEqual([]);
  });

  it("doesn't tell who has an account", async () => {
    await set(true);

    const taken = await register(jane.email);
    const free = await register(jack);

    expect(taken.body).toBe(free.body);
    expect(taken.statusCode).toBe(free.statusCode);
    expect(server.emails[0]?.subject).toContain("You already have");
  });

  it("leaves an invite of an admin alone, which goes once the account is there", async () => {
    await set(true);
    const invite = { email: jack, role: "member", teamIds: [] };
    const headers = { cookie: jane.cookie };
    await server.app.inject({ method: "POST", url: "/api/invites", headers, payload: invite });
    await register(jack);
    const pending = async () =>
      (await server.app.inject({ method: "GET", url: "/api/invites", headers })).json<Invite[]>();

    expect(await pending()).toHaveLength(2);
    await join(tokenIn(server.emails.at(-1)?.text), jack);
    expect(await pending()).toEqual([]);
  });

  it("stops links that were sent before when the rules change", async () => {
    await set(true);
    await register(jack);
    await set(false);

    expect((await join(tokenIn(server.emails[0]?.text), jack)).statusCode).toBe(404);
  });

  it("works with GitHub, for the same addresses", async () => {
    fakeGitHub({ id: 7, login: "jack", name: "Jack Doe", email: jack });
    await set(true, ["example.org"]);
    await continueWithGitHub();
    expect(await roleOf(jack)).toBeUndefined();

    await set(true, ["example.com"]);
    await continueWithGitHub();
    expect(await roleOf(jack)).toBe("member");
  });
});

describe("the limit on emails", () => {
  it("counts an hour, per address and in total", () => {
    let time = 0;
    const limit = createEmailLimit(() => time);
    const answers = Array.from({ length: 4 }, () => limit(jack));
    expect(answers).toEqual(["ok", "ok", "ok", "address"]);

    for (let index = 0; index < 97; index += 1) {
      limit(`${index.toString()}@example.com`);
    }
    expect(limit("new@example.com")).toBe("total");
    time = 60 * 60 * 1000 + 1;
    expect(limit(jack)).toBe("ok");
  });
});
