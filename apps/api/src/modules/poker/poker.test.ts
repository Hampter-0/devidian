import type { Poker, Task } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  notificationsFixture,
  type NotificationsFixture,
  type TestUser,
} from "../../testing/notifications-fixture.js";

const URL = "/api/projects/DEV/poker";

let world: NotificationsFixture;
let task: Task;

beforeEach(async () => {
  world = await notificationsFixture();
  task = await world.addTask("Clean the cage");
});

afterEach(async () => {
  await world.app.close();
});

const sit = async (actor: TestUser) =>
  (await world.call(actor, "POST", `${URL}/seat`)).json<Poker>();
const play = (actor: TestUser, card: string | null) =>
  world.call(actor, "PUT", `${URL}/card`, { card });
const deal = (taskId: string | null, deck = "points") =>
  world.call(world.jane, "PUT", `${URL}/task`, { taskId, deck });

const cards = ({ seats }: Poker) =>
  seats.map(({ person, voted, card }) => [person.name, voted, card]);

describe("planning poker", () => {
  it("hides the cards of others until they are turned", async () => {
    await sit(world.john);
    expect((await play(world.jane, "3")).statusCode).toBe(409);
    await deal(task.id);
    await play(world.jane, "3");
    expect(cards(await sit(world.john))).toEqual([
      ["Jane Doe", true, null],
      ["John Doe", false, null],
    ]);
    await play(world.john, "8");
    expect(cards(await sit(world.john))).toEqual([
      ["Jane Doe", true, null],
      ["John Doe", true, "8"],
    ]);
    await world.call(world.jane, "POST", `${URL}/reveal`);
    const shown = await sit(world.john);
    expect(shown).toMatchObject({ revealed: true, taskId: task.id });
    expect(cards(shown).map(([, , card]) => card)).toEqual(["3", "8"]);
    expect((await play(world.john, "5")).statusCode).toBe(409);
  });

  it("takes the cards back for a new round or another deck", async () => {
    await deal(task.id);
    await play(world.jane, "3");
    await world.call(world.jane, "POST", `${URL}/reveal`);
    await deal(task.id, "shirts");
    expect(await sit(world.jane)).toMatchObject({
      deck: "shirts",
      revealed: false,
      seats: [{ voted: false, card: null }],
    });
    expect((await play(world.jane, "3")).statusCode).toBe(400);
    expect((await play(world.jane, "XL")).statusCode).toBe(200);
    expect(cards((await play(world.jane, null)).json<Poker>())).toEqual([
      ["Jane Doe", false, null],
    ]);
  });

  it("forgets who left, unless they picked a card", async () => {
    await deal(task.id);
    await sit(world.john);
    const later = new Date(Date.now() + 60_000);
    const { poker } = world.services;
    const actor = { ...world.jane, name: "Jane Doe" } as unknown as Parameters<typeof poker.sit>[0];
    expect(await poker.sit(actor, "DEV", later)).toMatchObject({
      seats: [{ person: { name: "Jane Doe" } }],
    });
    await play(world.john, "5");
    const after = await poker.sit(actor, "DEV", new Date(later.getTime() + 60_000));
    expect(typeof after === "string" || after.seats).toHaveLength(2);
  });

  it("is only for the people and tasks of the project", async () => {
    await world.call(world.jane, "POST", "/api/projects", {
      name: "Website",
      key: "WEB",
      color: "#22c55e",
    });
    const other = await world.call(world.jane, "POST", "/api/projects/WEB/tasks", { title: "x" });
    expect((await deal(other.json<Task>().id)).statusCode).toBe(404);
    const url = "/api/projects/WEB/poker/seat";
    expect((await world.call(world.john, "POST", url)).statusCode).toBe(404);
  });
});
