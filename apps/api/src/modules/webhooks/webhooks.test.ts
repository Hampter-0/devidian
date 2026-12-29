import { createHmac } from "node:crypto";
import type {
  CreatedWebhook,
  MyTasks,
  Poll,
  Sprint,
  Task,
  Webhook,
  WebhookDelivery,
} from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import {
  notificationsFixture,
  type NotificationsFixture,
  type TestUser,
} from "../../testing/notifications-fixture.js";
import type { WebhookPayload } from "./webhook-payload.js";

let fixture: NotificationsFixture;

const input = {
  name: "Hampter news",
  kind: "json",
  url: "https://hooks.example.com/secret-part",
  events: ["task.created", "task.changed", "task.completed", "task.deleted", "comment.added"],
};
const WORKSPACE = "/api/webhooks";
const PROJECT = "/api/projects/DEV/webhooks";

async function add(place = PROJECT, changes: object = {}, actor: TestUser = fixture.jane) {
  const made = await fixture.call(actor, "POST", place, { ...input, ...changes });
  expect(made.statusCode).toBe(201);
  return made.json<CreatedWebhook>();
}
const later = (seconds: number) => new Date(Date.now() + seconds * 1000);
const run = (seconds = 20) => fixture.services.webhookDelivery.run(later(seconds));
const payloads = () => fixture.posts.map(({ body }) => JSON.parse(body) as WebhookPayload);
const heard = () => payloads().map(({ event, task }) => [event, task?.title]);
const log = async (id: string) =>
  (await fixture.call(fixture.jane, "GET", `/api/webhooks/${id}/deliveries`)).json<
    WebhookDelivery[]
  >();
const list = async (actor: TestUser, place = PROJECT) =>
  (await fixture.call(actor, "GET", place)).json<Webhook[]>();

beforeEach(async () => {
  fixture = await notificationsFixture();
});

afterEach(async () => {
  await fixture.app.close();
});

describe("what a webhook hears", () => {
  it("is signed and tells about a new task with what was filled in right after", async () => {
    const { secret } = await add();
    await fixture.addTask("Feed the hampter", { priority: "high" });
    await run(1);
    expect(fixture.posts).toEqual([]);
    await run();
    await run();
    expect(fixture.posts).toHaveLength(1);
    expect(payloads()[0]).toMatchObject({
      event: "task.created",
      actor: { id: fixture.jane.id, name: "Jane Doe" },
      project: { key: "DEV", name: "Devidian" },
      task: { ref: "DEV-1", title: "Feed the hampter", priority: "high", completed: false },
    });
    const [post] = fixture.posts;
    const headers = post?.headers ?? {};
    const signed = `${headers["webhook-id"] ?? ""}.${headers["webhook-timestamp"] ?? ""}.${post?.body ?? ""}`;
    const key = Buffer.from(secret?.replace("whsec_", "") ?? "", "base64");
    const signature = createHmac("sha256", key).update(signed).digest("base64");
    expect(headers["webhook-signature"]).toBe(`v1,${signature}`);
  });

  it("puts changes of one person together until something else happens", async () => {
    const task = await fixture.addTask("Feed the hampter");
    await add();
    await fixture.change(fixture.jane, task, { title: "Feed both hampters" });
    await fixture.change(fixture.jane, task, { dueDate: "2027-01-02" });
    await fixture.change(fixture.john, task, { priority: "low" });
    await fixture.change(fixture.jane, task, { position: 5 });
    await fixture.comment(fixture.john, task, "On it");
    await run(1);
    expect(payloads()).toMatchObject([
      { event: "task.changed", actor: { name: "Jane Doe" }, changes: ["title", "dates"] },
      { event: "task.changed", actor: { name: "John Doe" }, changes: ["priority"] },
      { event: "comment.added", comment: { text: "On it" } },
    ]);
    fixture.posts.length = 0;
    await fixture.change(fixture.jane, task, { completed: true });
    await fixture.call(fixture.jane, "DELETE", "/api/projects/DEV/tasks/1");
    await run();
    expect(heard()).toEqual([
      ["task.completed", "Feed both hampters"],
      ["task.deleted", "Feed both hampters"],
    ]);
  });

  it("knows the next round of a repeating task, copies and only what was asked for", async () => {
    await add(PROJECT, { events: ["task.created", "task.reopened"] });
    const task = await fixture.addTask("Clean the cage", {
      dueDate: "2026-12-29",
      repeat: { kind: "daily" },
    });
    await run();
    fixture.posts.length = 0;
    await fixture.change(fixture.jane, task, { completed: true });
    await fixture.change(fixture.jane, task, { completed: false });
    await fixture.call(fixture.jane, "POST", `/api/tasks/${task.id}/duplicate`, {
      title: "Copy of it",
      include: [],
    });
    await run();
    expect(heard().sort()).toEqual([
      ["task.created", "Clean the cage"],
      ["task.created", "Copy of it"],
      ["task.reopened", "Clean the cage"],
    ]);
  });

  it("tells about sprints and decisions", async () => {
    const { jane, call } = fixture;
    const events = ["sprint.started", "sprint.completed", "decision.asked", "decision.made"];
    await add(PROJECT, { events });
    const at = "/api/projects/DEV/sprints";
    const sprint = (await call(jane, "POST", at, { name: "Wheel" })).json<Sprint>();
    const days = { startDate: "2026-12-29", endDate: "2027-01-05" };
    await call(jane, "POST", `${at}/${sprint.id}/start`, days);
    await call(jane, "POST", `${at}/${sprint.id}/complete`, { moveTo: null });
    const poll = (
      await call(jane, "POST", "/api/projects/DEV/decisions", {
        question: "Which cage?",
        options: ["Big", "Small"],
      })
    ).json<Poll>();
    const outcome = { optionId: poll.options[0]?.id, reason: "Room to run" };
    await call(jane, "PUT", `/api/polls/${poll.id}/outcome`, outcome);
    await run();
    expect(payloads()).toMatchObject([
      { event: "sprint.started", sprint: { name: "Wheel", ...days } },
      { event: "sprint.completed", sprint: { url: "http://localhost:3000/projects/DEV/sprints" } },
      { event: "decision.asked", decision: { question: "Which cage?", outcome: null } },
      { event: "decision.made", decision: { outcome: "Big", reason: "Room to run" } },
    ]);
  });
});

describe("a webhook of the workspace", () => {
  it("only tells what the admin who made it can see", async () => {
    const { jane, john, call } = fixture;
    await add(WORKSPACE);
    await call(john, "POST", "/api/projects", { name: "Secret", key: "SEC", color: "#7c5cff" });
    await call(john, "POST", "/api/projects/SEC/tasks", { title: "Private" });
    const { personalKey } = (await call(jane, "GET", "/api/my-tasks")).json<MyTasks>();
    await call(jane, "POST", `/api/projects/${personalKey}/tasks`, { title: "Only mine" });
    const own = await call(jane, "POST", `/api/projects/${personalKey}/webhooks`, input);
    expect(own.statusCode).toBe(404);
    await fixture.addTask("Shared");
    await run();
    expect(heard()).toEqual([["task.created", "Shared"]]);
  });

  it("belongs to the admins, but only its creator says where it goes", async () => {
    const { jane, john, call } = fixture;
    const admin = await addUser(fixture, "Jack Doe", "admin");
    const { webhook, secret } = await add(WORKSPACE, { kind: "slack" });
    expect(secret).toBeNull();
    expect(JSON.stringify(webhook)).not.toContain("secret-part");
    expect(webhook).toMatchObject({ host: "hooks.example.com", mayEdit: true, last: null });
    expect((await call(john, "GET", WORKSPACE)).statusCode).toBe(403);
    expect((await call(john, "POST", WORKSPACE, input)).statusCode).toBe(403);
    expect(await list(admin, WORKSPACE)).toMatchObject([{ mayEdit: false }]);

    const at = `/api/webhooks/${webhook.id}`;
    expect((await call(john, "PATCH", at, { active: false })).statusCode).toBe(404);
    expect((await call(admin, "PATCH", at, { url: "https://example.com" })).statusCode).toBe(403);
    expect((await call(admin, "POST", `${at}/secret`)).statusCode).toBe(403);
    expect((await call(admin, "PATCH", at, { active: false })).json()).toMatchObject({
      active: false,
    });
    expect((await call(jane, "PATCH", at, { name: "News" })).json()).toMatchObject({
      name: "News",
      active: false,
    });
    expect((await call(admin, "DELETE", at)).statusCode).toBe(204);
    expect(await list(jane, WORKSPACE)).toEqual([]);
  });
});

describe("a webhook of a project", () => {
  it("is for everyone in it and nobody else", async () => {
    const { john, call } = fixture;
    const outsider = await addUser(fixture, "Jack Doe", "member");
    const { webhook } = await add(PROJECT, {}, john);
    expect(await list(fixture.jane)).toMatchObject([{ mayEdit: true, creator: { id: john.id } }]);
    expect((await call(outsider, "GET", PROJECT)).statusCode).toBe(404);
    const at = `/api/webhooks/${webhook.id}`;
    expect((await call(outsider, "GET", `${at}/deliveries`)).statusCode).toBe(404);
    expect((await call(outsider, "POST", `${at}/test`)).statusCode).toBe(404);
    expect((await call(outsider, "DELETE", at)).statusCode).toBe(404);
    expect((await call(john, "DELETE", "/api/webhooks/none")).statusCode).toBe(404);
  });

  it("checks what is filled in", async () => {
    const { jane, call } = fixture;
    for (const wrong of [
      { url: "" },
      { url: "example" },
      { url: "ftp://example.com" },
      { url: "https://jane:pass@example.com" },
      { events: [] },
      { events: ["task.eaten"] },
      { name: " " },
    ]) {
      expect((await call(jane, "POST", PROJECT, { ...input, ...wrong })).statusCode).toBe(400);
    }
  });

  it("gets a new secret when asked", async () => {
    const { webhook, secret } = await add();
    const at = `/api/webhooks/${webhook.id}/secret`;
    const next = (await fixture.call(fixture.jane, "POST", at)).json<{ secret: string }>();
    expect(next.secret).toMatch(/^whsec_/);
    expect(next.secret).not.toBe(secret);
  });
});

describe("sending", () => {
  const HOUR = 60 * 60;

  it("tries again later and later, and gives up in the end", async () => {
    const { webhook } = await add(PROJECT, { events: ["comment.added"] });
    const task: Task = await fixture.addTask("Feed the hampter");
    await fixture.comment(fixture.jane, task, "Hello");
    fixture.webhook.answer = 500;
    await run();
    expect(await log(webhook.id)).toMatchObject([{ state: "waiting", status: 500, tries: 1 }]);
    await run(30);
    expect(fixture.posts).toHaveLength(1);
    fixture.webhook.answer = "nothing";
    for (let round = 0; round < 8; round += 1) {
      await run(20 * HOUR);
    }
    expect(fixture.posts).toHaveLength(7);
    expect(await log(webhook.id)).toMatchObject([
      { state: "failed", status: null, error: "Could not connect", tries: 7, nextAt: null },
    ]);
    expect(await list(fixture.jane)).toMatchObject([{ last: { ok: false } }]);

    fixture.webhook.answer = 204;
    const [failed] = await log(webhook.id);
    const again = `/api/webhook-deliveries/${failed?.id ?? ""}/again`;
    expect((await fixture.call(fixture.jane, "POST", again)).statusCode).toBe(204);
    await run();
    expect(await log(webhook.id)).toMatchObject([{ state: "sent", status: 204, error: null }]);
    const ids = new Set(fixture.posts.map(({ headers }) => headers["webhook-id"]));
    expect(ids.size).toBe(1);
  });

  it("stops when the other side is gone, and when it is turned off", async () => {
    const { webhook } = await add();
    await fixture.addTask("Feed the hampter");
    fixture.webhook.answer = 410;
    await run();
    expect(await list(fixture.jane)).toMatchObject([{ active: false }]);
    const [gone] = await log(webhook.id);
    const again = `/api/webhook-deliveries/${gone?.id ?? ""}/again`;
    expect((await fixture.call(fixture.jane, "POST", again)).statusCode).toBe(409);

    const at = `/api/webhooks/${webhook.id}`;
    await fixture.call(fixture.jane, "PATCH", at, { active: true });
    await fixture.addTask("Clean the cage");
    await fixture.call(fixture.jane, "PATCH", at, { active: false });
    await fixture.addTask("Nobody hears this");
    fixture.posts.length = 0;
    await run();
    expect(fixture.posts).toEqual([]);
    expect(await log(webhook.id)).toMatchObject([
      { state: "failed", error: "The webhook was turned off" },
      { state: "failed", status: 410 },
    ]);
  });

  it("can be tested, also when it is turned off", async () => {
    const { webhook } = await add(PROJECT, { kind: "slack" });
    const at = `/api/webhooks/${webhook.id}`;
    await fixture.call(fixture.jane, "PATCH", at, { active: false });
    const tested = await fixture.call(fixture.jane, "POST", `${at}/test`);
    expect(tested.json()).toMatchObject({ event: "test", state: "sent", status: 200 });
    expect(fixture.posts).toHaveLength(1);
    expect(fixture.posts[0]?.headers).toEqual({});
    expect(fixture.posts[0]?.body).toContain("Jane Doe tested this webhook");
    fixture.webhook.answer = 404;
    expect((await fixture.call(fixture.jane, "POST", `${at}/test`)).json()).toMatchObject({
      state: "failed",
      status: 404,
    });
    await run(HOUR);
    expect(fixture.posts).toHaveLength(2);
    expect(await list(fixture.jane)).toMatchObject([{ last: { ok: false } }]);
  });

  it("forgets what it sent after a month", async () => {
    const { webhook } = await add();
    await fixture.addTask("Feed the hampter");
    await run();
    await fixture.services.webhookDelivery.cleanUp(later(29 * 24 * HOUR));
    expect(await log(webhook.id)).toHaveLength(1);
    await fixture.services.webhookDelivery.cleanUp(later(31 * 24 * HOUR));
    expect(await log(webhook.id)).toEqual([]);
  });
});
