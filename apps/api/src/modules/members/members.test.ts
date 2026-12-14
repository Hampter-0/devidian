import type { Member } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;

let server: Server;
let owner: TestUser;
let admin: TestUser;
let member: TestUser;

function changeRole(actor: TestUser, target: TestUser, role: string) {
  return server.app.inject({
    method: "PATCH",
    url: `/api/members/${target.id}`,
    headers: { cookie: actor.cookie },
    payload: { role },
  });
}

function remove(actor: TestUser, target: TestUser) {
  return server.app.inject({
    method: "DELETE",
    url: `/api/members/${target.id}`,
    headers: { cookie: actor.cookie },
  });
}

async function roleOf(target: TestUser) {
  const members = await server.services.members.list();
  return members.find((m) => m.id === target.id)?.role;
}

beforeEach(async () => {
  server = await createTestServer();
  owner = await addUser(server, "Jane Doe", "owner");
  admin = await addUser(server, "John Doe", "admin");
  member = await addUser(server, "Hampter", "member");
});

afterEach(async () => {
  await server.app.close();
});

describe("members", () => {
  it("lists everyone for signed-in members, oldest first", async () => {
    const response = await server.app.inject({
      method: "GET",
      url: "/api/members",
      headers: { cookie: member.cookie },
    });

    expect(response.json<Member[]>().map((m) => m.name)).toEqual([
      "Jane Doe",
      "John Doe",
      "Hampter",
    ]);
    expect((await server.app.inject({ method: "GET", url: "/api/members" })).statusCode).toBe(401);
  });

  it("lets admins manage members but not admins or the owner", async () => {
    expect((await changeRole(admin, member, "admin")).statusCode).toBe(403);
    expect((await remove(admin, owner)).statusCode).toBe(403);
    expect((await remove(member, admin)).statusCode).toBe(403);
    expect((await remove(admin, member)).statusCode).toBe(204);
    expect(await roleOf(member)).toBeUndefined();
  });

  it("lets the owner promote and demote admins", async () => {
    expect((await changeRole(owner, member, "admin")).statusCode).toBe(204);
    expect(await roleOf(member)).toBe("admin");
    expect((await changeRole(owner, admin, "member")).statusCode).toBe(204);
    expect(await roleOf(admin)).toBe("member");
  });

  it("never changes the owner or yourself", async () => {
    expect((await changeRole(owner, owner, "member")).statusCode).toBe(403);
    expect((await remove(admin, admin)).statusCode).toBe(403);
    expect((await changeRole(owner, member, "owner")).statusCode).toBe(400);
  });

  it("signs a removed member out", async () => {
    await remove(owner, member);

    const session = await server.app.inject({
      method: "GET",
      url: "/api/auth/get-session",
      headers: { cookie: member.cookie },
    });

    expect(session.json<unknown>()).toBeNull();
  });
});
