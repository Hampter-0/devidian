import type { ProjectPerson, ProjectRole } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import {
  notificationsFixture,
  type NotificationsFixture,
  type TestUser,
} from "../../testing/notifications-fixture.js";

const URL = "/api/project-roles";
const PEOPLE = "/api/projects/DEV/people";

let world: NotificationsFixture;

beforeEach(async () => {
  world = await notificationsFixture();
});

afterEach(async () => {
  await world.app.close();
});

const add = (name: string, actor: TestUser = world.jane) =>
  world.call(actor, "POST", URL, { name, color: "#22C55E" });
const people = async () => (await world.call(world.john, "GET", PEOPLE)).json<ProjectPerson[]>();
const assign = (userId: string, roleIds: string[]) =>
  world.call(world.john, "PUT", `${PEOPLE}/${userId}/roles`, { roleIds });

describe("project roles", () => {
  it("are made by admins, each name once", async () => {
    const master = (await add("Scrum master")).json<ProjectRole>();
    expect(master).toMatchObject({ name: "Scrum master", color: "#22c55e" });
    expect((await add("scrum MASTER")).statusCode).toBe(409);
    expect((await add("Note taker", world.john)).statusCode).toBe(403);

    const url = `${URL}/${master.id}`;
    const renamed = await world.call(world.jane, "PATCH", url, { name: "Scrum Master" });
    expect(renamed.json()).toMatchObject({ name: "Scrum Master" });
    expect((await world.call(world.john, "GET", URL)).json()).toHaveLength(1);
    expect((await world.call(world.jane, "PATCH", `${URL}/nope`, {})).statusCode).toBe(404);
  });

  it("are given to people per project, by anyone in it", async () => {
    const master = (await add("Scrum master")).json<ProjectRole>();
    const taker = (await add("Note taker")).json<ProjectRole>();
    const given = await assign(world.jane.id, [master.id, taker.id]);
    expect(given.json<ProjectPerson>().roleIds).toEqual([taker.id, master.id]);
    expect(await people()).toMatchObject([
      { name: "Jane Doe", roleIds: [taker.id, master.id] },
      { name: "John Doe", roleIds: [] },
    ]);

    await assign(world.jane.id, [taker.id]);
    await world.call(world.jane, "DELETE", `${URL}/${taker.id}`);
    expect((await people())[0]?.roleIds).toEqual([]);
  });

  it("are only for people in the project", async () => {
    const outsider = await addUser(world, "Hampter", "member");
    expect((await assign(outsider.id, [])).statusCode).toBe(404);
    expect((await world.call(outsider, "GET", PEOPLE)).statusCode).toBe(404);
  });
});
