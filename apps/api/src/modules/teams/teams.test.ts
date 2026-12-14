import type { Team } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;

let server: Server;
let admin: TestUser;
let member: TestUser;

function request(
  actor: TestUser,
  method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE",
  url: string,
  payload?: object,
) {
  return server.app.inject({ method, url, headers: { cookie: actor.cookie }, payload });
}

async function createTeam(name: string) {
  return (await request(admin, "POST", "/api/teams", { name })).json<Team>();
}

beforeEach(async () => {
  server = await createTestServer();
  admin = await addUser(server, "Jane Doe", "admin");
  member = await addUser(server, "Hampter", "member");
});

afterEach(async () => {
  await server.app.close();
});

describe("teams", () => {
  it("creates, renames and lists teams by name", async () => {
    const design = await createTeam("Design");
    await createTeam("Backend");
    const renamed = await request(admin, "PATCH", `/api/teams/${design.id}`, { name: "Product" });
    const list = await request(member, "GET", "/api/teams");

    expect(renamed.json<Team>().name).toBe("Product");
    expect(list.json<Team[]>().map((t) => t.name)).toEqual(["Backend", "Product"]);
  });

  it("refuses duplicate names, ignoring case", async () => {
    const backend = await createTeam("Backend");
    const frontend = await createTeam("Frontend");

    expect((await request(admin, "POST", "/api/teams", { name: "backend" })).statusCode).toBe(409);
    expect(
      (await request(admin, "PATCH", `/api/teams/${frontend.id}`, { name: "BACKEND" })).statusCode,
    ).toBe(409);
    expect(
      (await request(admin, "PATCH", `/api/teams/${backend.id}`, { name: "backend" })).statusCode,
    ).toBe(200);
  });

  it("sets team members and ignores unknown users", async () => {
    const team = await createTeam("Backend");

    const response = await request(admin, "PUT", `/api/teams/${team.id}/members`, {
      userIds: [member.id, admin.id, member.id, "00000000-0000-4000-8000-000000000000"],
    });

    expect(response.json<Team>().memberIds.sort()).toEqual([admin.id, member.id].sort());
  });

  it("drops people from teams when they are removed from the workspace", async () => {
    const team = await createTeam("Backend");
    await request(admin, "PUT", `/api/teams/${team.id}/members`, { userIds: [member.id] });

    await request(admin, "DELETE", `/api/members/${member.id}`);

    expect((await server.services.teams.list())[0]?.memberIds).toEqual([]);
  });

  it("deletes a team", async () => {
    const team = await createTeam("Backend");

    expect((await request(admin, "DELETE", `/api/teams/${team.id}`)).statusCode).toBe(204);
    expect(await server.services.teams.list()).toEqual([]);
  });

  it("lets only admins manage teams", async () => {
    const team = await createTeam("Backend");

    expect((await request(member, "POST", "/api/teams", { name: "Mine" })).statusCode).toBe(403);
    expect((await request(member, "DELETE", `/api/teams/${team.id}`)).statusCode).toBe(403);
    expect(
      (await request(member, "PUT", `/api/teams/${team.id}/members`, { userIds: [] })).statusCode,
    ).toBe(403);
  });
});
