import { sql } from "@devidian/db";
import type { CreatedInvite, Invite, InvitePreview } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser, PASSWORD, signIn } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;

let server: Server;
let owner: TestUser;
let admin: TestUser;

const newcomer = {
  name: "Hampter",
  email: "hampter@example.com",
  password: PASSWORD,
  confirmPassword: PASSWORD,
};

async function invite(actor: TestUser, payload: object) {
  const response = await server.app.inject({
    method: "POST",
    url: "/api/invites",
    headers: { cookie: actor.cookie },
    payload,
  });
  return { response, created: response.json<CreatedInvite>() };
}

function tokenOf(created: CreatedInvite) {
  return created.url.split("/join/")[1] ?? "";
}

function accept(token: string, payload: object = newcomer) {
  return server.app.inject({ method: "POST", url: `/api/join/${token}`, payload });
}

beforeEach(async () => {
  server = await createTestServer();
  owner = await addUser(server, "Jane Doe", "owner");
  admin = await addUser(server, "John Doe", "admin");
});

afterEach(async () => {
  await server.app.close();
});

describe("invites", () => {
  it("emails an invite and lets the person join with the invited role", async () => {
    const { response, created } = await invite(owner, {
      email: "Hampter@Example.com",
      role: "admin",
    });
    const token = tokenOf(created);
    const preview = await server.app.inject({ method: "GET", url: `/api/join/${token}` });

    expect(response.statusCode).toBe(201);
    expect(created.url).toBe(`http://localhost:3000/join/${token}`);
    expect(server.emails[0]?.to).toBe("hampter@example.com");
    expect(server.emails[0]?.text).toContain(created.url);
    expect(preview.json<InvitePreview>()).toEqual({
      workspaceName: "Devidian",
      selfRegistered: false,
      email: "hampter@example.com",
      role: "admin",
    });

    expect((await accept(token)).statusCode).toBe(201);
    expect(await signIn(server.app, newcomer.email)).toContain("session_token=");
    const members = await server.services.members.list();
    expect(members.find((m) => m.email === newcomer.email)?.role).toBe("admin");
  });

  it("uses the invited email even if the form says otherwise", async () => {
    const { created } = await invite(admin, { email: "hampter@example.com", role: "member" });

    await accept(tokenOf(created), { ...newcomer, email: "someone.else@example.com" });

    const emails = (await server.services.members.list()).map((m) => m.email);
    expect(emails).toContain("hampter@example.com");
    expect(emails).not.toContain("someone.else@example.com");
  });

  it("creates a link invite without email that works only once", async () => {
    const { created } = await invite(admin, { email: "", role: "member" });
    const token = tokenOf(created);

    expect(created.emailSent).toBe(false);
    expect(server.emails).toHaveLength(0);
    expect((await accept(token)).statusCode).toBe(201);
    expect((await accept(token, { ...newcomer, email: "two@example.com" })).statusCode).toBe(404);
  });

  it("lets as many people join with a link as it is for", async () => {
    const { created } = await invite(admin, { role: "member", maxUses: 2 });
    const token = tokenOf(created);
    const join = (name: string) => accept(token, { ...newcomer, email: `${name}@example.com` });

    expect((await join("one")).statusCode).toBe(201);
    expect((await join("one")).statusCode).toBe(409);
    expect((await server.services.invites.listPending())[0]).toMatchObject({ maxUses: 2, uses: 1 });
    // Two people at the same time, with room for one.
    const last = await Promise.all([join("two"), join("three")]);
    expect(last.map(({ statusCode }) => statusCode).sort()).toEqual([201, 404]);
    expect(await server.services.invites.listPending()).toEqual([]);
  });

  it("keeps an emailed invite for one person and refuses odd numbers", async () => {
    const { created } = await invite(admin, { email: "x@example.com", role: "member", maxUses: 5 });
    expect(created.invite.maxUses).toBe(1);
    for (const maxUses of [0, 1.5, 1001, "many"]) {
      expect((await invite(admin, { role: "member", maxUses })).response.statusCode).toBe(400);
    }
  });

  it("only lets the owner invite admins", async () => {
    const { response } = await invite(admin, { email: "x@example.com", role: "admin" });

    expect(response.statusCode).toBe(403);
  });

  it("refuses to invite someone who is already a member", async () => {
    const { response } = await invite(owner, { email: admin.email, role: "member" });

    expect(response.statusCode).toBe(409);
  });

  it("lists pending invites and revokes them", async () => {
    const { created } = await invite(owner, { email: "hampter@example.com", role: "member" });
    const list = await server.app.inject({
      method: "GET",
      url: "/api/invites",
      headers: { cookie: admin.cookie },
    });
    const revoke = await server.app.inject({
      method: "DELETE",
      url: `/api/invites/${created.invite.id}`,
      headers: { cookie: admin.cookie },
    });

    expect(list.json<Invite[]>()).toEqual([
      expect.objectContaining({ email: "hampter@example.com", invitedBy: "Jane Doe" }),
    ]);
    expect(revoke.statusCode).toBe(204);
    expect((await accept(tokenOf(created))).statusCode).toBe(404);
  });

  it("replaces an older invite for the same email", async () => {
    const first = await invite(owner, { email: "hampter@example.com", role: "member" });
    await invite(owner, { email: "hampter@example.com", role: "member" });

    expect((await accept(tokenOf(first.created))).statusCode).toBe(404);
  });

  it("rejects expired and unknown invites", async () => {
    const { created } = await invite(owner, { email: "hampter@example.com", role: "member" });
    await server.db.execute(sql`update invitation set expires_at = now() - interval '1 day'`);

    expect((await accept(tokenOf(created))).statusCode).toBe(404);
    expect((await accept("not-a-real-token")).statusCode).toBe(404);
  });

  it("keeps members out of invite management", async () => {
    const member = await addUser(server, "Hampter Two", "member");

    const { response } = await invite(member, { email: "x@example.com", role: "member" });

    expect(response.statusCode).toBe(403);
  });
});
