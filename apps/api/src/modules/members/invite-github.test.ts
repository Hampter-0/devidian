import type { CreateInviteInput, CreatedInvite } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeGitHub } from "../../testing/fake-github.js";
import { addUser, cookieHeader } from "../../testing/members-fixture.js";
import { createTestServer, testEnv } from "../../testing/test-server.js";

const env = { ...testEnv, GITHUB_CLIENT_ID: "test-client", GITHUB_CLIENT_SECRET: "test-secret" };
const hampter = { id: 7, login: "hampter", name: "Hampter", email: "hampter@example.com" };

type Server = Awaited<ReturnType<typeof createTestServer>>;
let server: Server;

async function createInvite(input: CreateInviteInput) {
  const owner = await addUser(server, "Jane Doe", "owner");
  const created = (await server.services.invites.create(
    { ...owner, role: "owner", image: null, mustChangePassword: false, twoFactorEnabled: false },
    input,
  )) as CreatedInvite;
  return created.url.split("/join/")[1] ?? "";
}

async function joinWithGitHub(token: string | undefined) {
  let inviteCookie = "";
  if (token) {
    const start = await server.app.inject({ method: "POST", url: `/api/join/${token}/github` });
    inviteCookie = cookieHeader(start.headers["set-cookie"]);
  }
  const signIn = await server.app.inject({
    method: "POST",
    url: "/api/auth/sign-in/social",
    headers: { origin: env.APP_URL },
    payload: {
      provider: "github",
      callbackURL: "/",
      errorCallbackURL: "/join",
      requestSignUp: true,
    },
  });
  const state = new URL(signIn.json<{ url: string }>().url).searchParams.get("state") ?? "";
  const cookie = [inviteCookie, cookieHeader(signIn.headers["set-cookie"])].filter(Boolean);
  return server.app.inject({
    method: "GET",
    url: `/api/auth/callback/github?code=test-code&state=${state}`,
    headers: { cookie: cookie.join("; ") },
  });
}

async function memberWithEmail(email: string) {
  return (await server.services.members.list()).find((m) => m.email === email);
}

beforeEach(async () => {
  server = await createTestServer({}, env);
});

afterEach(async () => {
  vi.restoreAllMocks();
  await server.app.close();
});

describe("joining with GitHub", () => {
  it("creates the account with the invited role and uses up the invite", async () => {
    fakeGitHub(hampter);
    const token = await createInvite({ role: "admin", teamIds: [], maxUses: 1 });

    const callback = await joinWithGitHub(token);

    expect(callback.headers.location).toBe("/");
    expect((await memberWithEmail(hampter.email))?.role).toBe("admin");
    expect(await server.services.invites.preview(token)).toBeUndefined();
  });

  it("accepts an email invite when the GitHub email matches", async () => {
    fakeGitHub(hampter);
    const token = await createInvite({
      email: hampter.email,
      role: "member",
      teamIds: [],
      maxUses: 1,
    });

    await joinWithGitHub(token);

    expect((await memberWithEmail(hampter.email))?.role).toBe("member");
  });

  it("refuses an email invite for another address", async () => {
    fakeGitHub({ ...hampter, email: "someone.else@example.com" });
    const token = await createInvite({
      email: hampter.email,
      role: "member",
      teamIds: [],
      maxUses: 1,
    });

    const callback = await joinWithGitHub(token);

    expect(callback.headers.location).toBe("/join?error=unable_to_create_user");
    expect(await memberWithEmail("someone.else@example.com")).toBeUndefined();
    expect(await server.services.invites.preview(token)).toBeDefined();
  });

  it("refuses GitHub sign-up without an invite", async () => {
    fakeGitHub(hampter);

    const callback = await joinWithGitHub(undefined);

    expect(callback.headers.location).toBe("/join?error=unable_to_create_user");
    expect(await memberWithEmail(hampter.email)).toBeUndefined();
  });
});
