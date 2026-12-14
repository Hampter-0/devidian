import type { AddedUser, CreatedInvite, Team } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeGitHub } from "../../testing/fake-github.js";
import { addUser, cookieHeader, PASSWORD } from "../../testing/members-fixture.js";
import { createTestServer, testEnv } from "../../testing/test-server.js";

const env = { ...testEnv, GITHUB_CLIENT_ID: "test-client", GITHUB_CLIENT_SECRET: "test-secret" };

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;

let server: Server;
let owner: TestUser;
let backend: Team;
let design: Team;

async function createTeam(name: string) {
  const response = await server.app.inject({
    method: "POST",
    url: "/api/teams",
    headers: { cookie: owner.cookie },
    payload: { name },
  });
  return response.json<Team>();
}

async function invite(teamIds: string[]) {
  const response = await server.app.inject({
    method: "POST",
    url: "/api/invites",
    headers: { cookie: owner.cookie },
    payload: { role: "member", teamIds },
  });
  const created = response.json<CreatedInvite>();
  return { created, token: created.url.split("/join/")[1] ?? "" };
}

async function teamsOf(email: string) {
  const member = (await server.services.members.list()).find((m) => m.email === email);
  const teams = await server.services.teams.list();
  return teams.filter((t) => t.memberIds.includes(member?.id ?? "")).map((t) => t.name);
}

beforeEach(async () => {
  server = await createTestServer({}, env);
  owner = await addUser(server, "Jane Doe", "owner");
  backend = await createTeam("Backend");
  design = await createTeam("Design");
});

afterEach(async () => {
  vi.restoreAllMocks();
  await server.app.close();
});

describe("assigning teams", () => {
  it("remembers the teams on an invite and adds them when someone joins with a password", async () => {
    const { created, token } = await invite([backend.id, "00000000-0000-4000-8000-000000000000"]);

    await server.app.inject({
      method: "POST",
      url: `/api/join/${token}`,
      payload: {
        name: "Hampter",
        email: "hampter@example.com",
        password: PASSWORD,
        confirmPassword: PASSWORD,
      },
    });

    expect(created.invite.teamIds).toEqual([backend.id]);
    expect(await teamsOf("hampter@example.com")).toEqual(["Backend"]);
  });

  it("adds teams when someone joins with GitHub", async () => {
    fakeGitHub({ id: 9, login: "hampter", name: "Hampter", email: "hampter@example.com" });
    const { token } = await invite([backend.id, design.id]);

    const start = await server.app.inject({ method: "POST", url: `/api/join/${token}/github` });
    const signIn = await server.app.inject({
      method: "POST",
      url: "/api/auth/sign-in/social",
      headers: { origin: env.APP_URL },
      payload: { provider: "github", callbackURL: "/", requestSignUp: true },
    });
    const state = new URL(signIn.json<{ url: string }>().url).searchParams.get("state") ?? "";
    const cookie = [
      cookieHeader(start.headers["set-cookie"]),
      cookieHeader(signIn.headers["set-cookie"]),
    ];
    await server.app.inject({
      method: "GET",
      url: `/api/auth/callback/github?code=test-code&state=${state}`,
      headers: { cookie: cookie.join("; ") },
    });

    expect(await teamsOf("hampter@example.com")).toEqual(["Backend", "Design"]);
  });

  it("adds teams to a user created with a temporary password", async () => {
    const response = await server.app.inject({
      method: "POST",
      url: "/api/members",
      headers: { cookie: owner.cookie },
      payload: {
        name: "Hampter",
        email: "hampter@example.com",
        role: "member",
        teamIds: [design.id],
      },
    });

    expect(response.json<AddedUser>().member.email).toBe("hampter@example.com");
    expect(await teamsOf("hampter@example.com")).toEqual(["Design"]);
  });
});
