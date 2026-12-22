import type { InboxPage, Task, Unread } from "@devidian/shared";
import { eq, user } from "@devidian/db";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type TestUser = Awaited<ReturnType<typeof addUser>>;

let server: Awaited<ReturnType<typeof createTestServer>>;
let jane: TestUser;
let john: TestUser;

function call(
  actor: TestUser,
  method: "GET" | "POST" | "PATCH" | "PUT",
  url: string,
  payload?: object,
) {
  return server.app.inject({ method, url, headers: { cookie: actor.cookie }, payload });
}

async function inbox(actor: TestUser) {
  return (await call(actor, "GET", "/api/inbox")).json<InboxPage>().items;
}

describe("the tasks of today", () => {
  const at = (time: string) => new Date(`2026-12-24T${time}:00Z`);

  beforeEach(async () => {
    server = await createTestServer();
    jane = await addUser(server, "Jane Doe", "member");
    john = await addUser(server, "John Doe", "member");
    await call(jane, "POST", "/api/projects", { name: "Devidian", key: "DEV", color: "#7c5cff" });
    const memberIds = [jane.id, john.id];
    await call(jane, "PUT", "/api/projects/DEV/access", { memberIds });
    await server.db.update(user).set({ timezone: "Europe/Amsterdam" }).where(eq(user.id, john.id));
    await server.db.update(user).set({ timezone: "Asia/Tokyo" }).where(eq(user.id, jane.id));
    for (const [title, dueDate] of [
      ["Today", "2026-12-24"],
      ["Late", "2026-12-20"],
      ["Later", "2026-12-25"],
    ]) {
      const task = (await call(jane, "POST", "/api/projects/DEV/tasks", { title })).json<Task>();
      const url = `/api/projects/DEV/tasks/${String(task.number)}`;
      await call(john, "PATCH", url, { assigneeIds: [john.id], dueDate });
    }
  });

  afterEach(async () => {
    await server.app.close();
  });

  it("come once, in your own morning", async () => {
    const { dailyTasks } = server.services;
    await dailyTasks.run(at("05:30"));
    expect(await inbox(john)).toEqual([]);
    await dailyTasks.run(at("06:10"));
    await dailyTasks.run(at("06:20"));
    const items = await inbox(john);
    expect(items).toMatchObject([{ kind: "today", day: "2026-12-24", task: null }]);
    expect(items[0]?.tasks.map(({ title }) => title)).toEqual(["Late", "Today"]);
    const unread = (await call(john, "GET", "/api/inbox/unread")).json<Unread>();
    expect(unread.count).toBe(1);
  });

  it("don't come later in the day or without anything due", async () => {
    await server.services.dailyTasks.run(at("13:00"));
    expect(await inbox(john)).toEqual([]);
    await server.services.dailyTasks.run(at("00:00"));
    expect((await inbox(jane)).map(({ kind }) => kind)).not.toContain("today");
  });
});
