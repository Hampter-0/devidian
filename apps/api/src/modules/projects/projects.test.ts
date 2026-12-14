import type { Project, Team } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;
type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

let server: Server;
let owner: TestUser;
let jane: TestUser;
let hampter: TestUser;

function call(actor: TestUser, method: Method, url: string, payload?: object) {
  return server.app.inject({ method, url, headers: { cookie: actor.cookie }, payload });
}

async function create(actor: TestUser, payload: object) {
  const body = { name: "Devidian", key: "dev", color: "#7c5cff", ...payload };
  return call(actor, "POST", "/api/projects", body);
}

async function visibleKeys(actor: TestUser, archived = false) {
  const response = await call(actor, "GET", `/api/projects?archived=${String(archived)}`);
  return response.json<Project[]>().map((p) => p.key);
}

beforeEach(async () => {
  server = await createTestServer();
  owner = await addUser(server, "Owner", "owner");
  jane = await addUser(server, "Jane Doe", "member");
  hampter = await addUser(server, "Hampter", "member");
});

afterEach(async () => {
  await server.app.close();
});

describe("creating projects", () => {
  it("adds the creator, uppercases the key and marks a solo project as private", async () => {
    const response = await create(jane, {});
    const project = response.json<Project>();

    expect(response.statusCode).toBe(201);
    expect(project).toMatchObject({ key: "DEV", memberIds: [jane.id], isPrivate: true });
    expect((await create(hampter, { name: "Other" })).statusCode).toBe(409);
  });

  it("keeps private projects hidden from the owner and admins", async () => {
    await create(jane, {});

    expect(await visibleKeys(owner)).toEqual([]);
    expect((await call(owner, "GET", "/api/projects/DEV")).statusCode).toBe(404);
    expect((await call(owner, "DELETE", "/api/projects/DEV")).statusCode).toBe(404);
  });

  it("shares a project with people and teams", async () => {
    const team = (await call(owner, "POST", "/api/teams", { name: "Backend" })).json<Team>();
    await call(owner, "PUT", `/api/teams/${team.id}/members`, { userIds: [hampter.id] });

    const project = (await create(jane, { teamIds: [team.id] })).json<Project>();

    expect(project.isPrivate).toBe(false);
    expect(await visibleKeys(hampter)).toEqual(["DEV"]);
    expect(await visibleKeys(owner)).toEqual([]);

    await call(owner, "PUT", `/api/teams/${team.id}/members`, { userIds: [] });
    expect(await visibleKeys(hampter)).toEqual([]);
  });
});

describe("managing projects", () => {
  beforeEach(async () => {
    await create(jane, { memberIds: [hampter.id] });
  });

  it("renames, recolours and archives", async () => {
    const response = await call(hampter, "PATCH", "/api/projects/dev", {
      name: "Devidian app",
      color: "#22C55E",
      archived: true,
    });

    expect(response.json<Project>()).toMatchObject({ name: "Devidian app", color: "#22c55e" });
    expect(await visibleKeys(jane)).toEqual([]);
    expect(await visibleKeys(jane, true)).toEqual(["DEV"]);
  });

  it("pins per person", async () => {
    await call(hampter, "PUT", "/api/projects/DEV/pin");

    const forHampter = (await call(hampter, "GET", "/api/projects/DEV")).json<Project>();
    const forJane = (await call(jane, "GET", "/api/projects/DEV")).json<Project>();

    expect(forHampter.pinned).toBe(true);
    expect(forJane.pinned).toBe(false);
  });

  it("changes access, refuses to leave nobody, and lets you remove yourself", async () => {
    const empty = await call(jane, "PUT", "/api/projects/DEV/access", {
      memberIds: [],
      teamIds: [],
    });
    const leave = await call(jane, "PUT", "/api/projects/DEV/access", { memberIds: [hampter.id] });

    expect(empty.statusCode).toBe(400);
    expect(leave.statusCode).toBe(204);
    expect(await visibleKeys(jane)).toEqual([]);
    expect(await visibleKeys(hampter)).toEqual(["DEV"]);
  });

  it("lets only the creator or an admin with access delete it", async () => {
    expect((await call(hampter, "DELETE", "/api/projects/DEV")).statusCode).toBe(403);
    expect((await call(jane, "DELETE", "/api/projects/DEV")).statusCode).toBe(204);
    expect(await visibleKeys(hampter)).toEqual([]);
  });
});
