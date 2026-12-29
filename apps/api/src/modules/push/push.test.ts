import { createECDH, randomBytes } from "node:crypto";
import { addPushDeviceSchema, type PushPage, type Task } from "@devidian/shared";
import { eq, session } from "@devidian/db";
import { generateRequestDetails } from "web-push";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  notificationsFixture,
  type NotificationsFixture,
  type TestUser,
} from "../../testing/notifications-fixture.js";
import { createVapid } from "./vapid.js";

let fixture: NotificationsFixture;
let task: Task;

const later = (seconds: number) => new Date(Date.now() + seconds * 1000);
const keys = {
  p256dh: createECDH("prime256v1").generateKeys("base64url"),
  auth: randomBytes(16).toString("base64url"),
};
const deviceAt = (name: string) => ({
  endpoint: `https://updates.push.services.mozilla.com/wpush/v2/${name}`,
  keys,
});

const turnOn = (actor: TestUser, name = actor.id) =>
  fixture.call(actor, "PUT", "/api/push/device", deviceAt(name));
const page = async (actor: TestUser) =>
  (await fixture.call(actor, "GET", "/api/push")).json<PushPage>();
const run = (seconds = 6) => fixture.services.push.run(later(seconds));
const titles = () => fixture.pushes.map(({ message }) => message.title);

beforeEach(async () => {
  fixture = await notificationsFixture();
  task = await fixture.addTask("Feed the hampter");
  await turnOn(fixture.john);
});

afterEach(async () => {
  await fixture.app.close();
});

const assign = () => fixture.change(fixture.jane, task, { assigneeIds: [fixture.john.id] });

describe("push messages", () => {
  it("come after a few seconds, once, on every device", async () => {
    const { pushes, services } = fixture;
    await assign();
    await services.push.run(later(1));
    expect(pushes).toEqual([]);
    await run();
    await run(600);
    expect(pushes).toEqual([
      {
        device: deviceAt(fixture.john.id),
        message: {
          title: "Feed the hampter",
          body: "Jane Doe assigned this task to you",
          path: "/tasks/DEV-1",
          tag: task.id,
        },
      },
    ]);
  });

  it("stay away for what you read already or turned off", async () => {
    const { call, inbox, john, jane, settings, comment, pushes } = fixture;
    await assign();
    const ids = (await inbox(john)).map(({ id }) => id);
    await call(john, "PATCH", "/api/inbox", { ids, read: true });
    await settings(john, { channels: { commented: { app: true, email: true, push: false } } });
    await comment(jane, task, "Hi");
    await run();
    expect(pushes).toEqual([]);
  });

  it("can be the only place", async () => {
    const { john, jane, settings, comment, inbox, emails, sendMail } = fixture;
    await assign();
    await settings(john, { channels: { commented: { app: false, email: false, push: true } } });
    const before = await inbox(john);
    await comment(jane, task, "The **wheel** broke");
    await run();
    expect(await inbox(john)).toEqual(before);
    expect(fixture.pushes.at(-1)?.message.body).toBe("Jane Doe commented\nThe wheel broke");
    await sendMail(later(60 * 60));
    expect(emails).toHaveLength(1);
  });

  it("wait until you can be disturbed, and then come as one", async () => {
    const { john, settings, addTask, pushes } = fixture;
    const quiet = { hours: false, from: "18:00", until: "08:00" };
    await settings(john, { quiet: { ...quiet, daysOff: [0, 1, 2, 3, 4, 5, 6] } });
    for (const title of ["Clean the cage", "Buy hay", "Fix the wheel", "Fill the bottle"]) {
      await addTask(title, { assigneeIds: [john.id] });
    }
    await run();
    expect(pushes).toEqual([]);
    await settings(john, { quiet: { ...quiet, daysOff: [] } });
    await run();
    expect(pushes.map(({ message }) => message)).toEqual([
      { title: "4 updates", body: "Hampter Inc", path: "/inbox", tag: "inbox" },
    ]);
  });

  it("tell about meetings and what is due today", async () => {
    const { call, jane, john, services, change } = fixture;
    await assign();
    await run();
    fixture.pushes.length = 0;
    await call(jane, "POST", "/api/projects/DEV/meetings", {
      title: "Stand-up",
      description: "",
      location: "",
      startDate: "2027-01-20",
      startTime: "09:00",
      minutes: 15,
      timezone: "Europe/Amsterdam",
      repeat: null,
      untilDate: null,
      everyone: false,
      personIds: [john.id],
      teamIds: [],
    });
    await run();
    await change(jane, task, { dueDate: "2027-01-20" });
    await run();
    await services.dailyTasks.run(new Date("2027-01-20T07:00:00Z"));
    await services.push.run(new Date("2027-01-20T07:00:06Z"));
    expect(titles()).toEqual(["Stand-up", "Feed the hampter", "Your tasks for today"]);
    expect(fixture.pushes[0]?.message.path).toBe("/projects/DEV/planning");
    expect(fixture.pushes[2]?.message.body).toBe("Feed the hampter");
  });

  it("try again when the push service is down", async () => {
    const { push } = fixture;
    push.result = "error";
    await assign();
    await run();
    push.result = "sent";
    await run();
    expect(titles()).toEqual([]);
    await run(10 * 60);
    expect(titles()).toEqual(["Feed the hampter"]);
  });
});

describe("devices", () => {
  it("are yours, and stop when they are signed out or gone", async () => {
    const { john, jane, db, push } = fixture;
    expect((await page(jane)).devices).toEqual([]);
    expect((await page(john)).devices).toMatchObject([{ current: true }]);
    push.result = "gone";
    await assign();
    await run();
    expect((await page(john)).devices).toEqual([]);

    await turnOn(john);
    await db
      .update(session)
      .set({ expiresAt: new Date(0) })
      .where(eq(session.userId, john.id));
    fixture.pushes.length = 0;
    await run(600);
    expect(fixture.pushes).toEqual([]);
  });

  it("belong to who signed in there last", async () => {
    const { john, jane } = fixture;
    await turnOn(jane, john.id);
    expect((await page(john)).devices).toEqual([]);
    expect((await page(jane)).devices).toHaveLength(1);
    await turnOn(jane, "renewed");
    expect((await page(jane)).devices).toHaveLength(1);
  });

  it("can be tried and turned off", async () => {
    const { call, john, jane } = fixture;
    expect((await call(john, "POST", "/api/push/test")).statusCode).toBe(204);
    expect(titles()).toEqual(["Notifications work"]);
    expect((await call(jane, "POST", "/api/push/test")).statusCode).toBe(502);
    await call(john, "DELETE", "/api/push/device");
    expect((await call(john, "POST", "/api/push/test")).statusCode).toBe(502);
  });

  it.each([
    "http://fcm.googleapis.com/x",
    "https://localhost/x",
    "https://169.254.169.254/x",
    "https://example.com/fcm.googleapis.com/x",
    "https://fcm.googleapis.com.example.com/x",
    "https://fcm.googleapis.com@example.com/x",
    "https://fcm.googleapis.com:8080/x",
    "https://evilfcm.googleapis.com/x",
  ])("can't point at %s", async (endpoint) => {
    const response = await fixture.call(fixture.john, "PUT", "/api/push/device", {
      endpoint,
      keys,
    });
    expect(response.statusCode).toBe(400);
  });

  it.each([
    "https://fcm.googleapis.com/fcm/send/a:b",
    "https://web.push.apple.com/abc",
    "https://db5p.notify.windows.com/w/?token=abc",
  ])("can be at %s", (endpoint) => {
    expect(addPushDeviceSchema.safeParse({ endpoint, keys }).success).toBe(true);
  });
});

describe("the Android app", () => {
  const app = { token: "cHampter_1:APA91b-wheel_cage" };

  it("gets the same messages, without keys", async () => {
    const { call, john } = fixture;
    await call(john, "PUT", "/api/push/device", app);
    await assign();
    await run();
    expect(fixture.pushes.map(({ device }) => device)).toEqual([app]);
    expect((await page(john)).firebase).toBeNull();
  });

  it("needs a real token", async () => {
    const token = "https://example.com/not-a-token";
    const response = await fixture.call(fixture.john, "PUT", "/api/push/device", { token });
    expect(response.statusCode).toBe(400);
  });
});

describe("the key of the server", () => {
  const secret = "test-secret-that-is-at-least-32-characters-long";

  it("stays the same and signs messages", () => {
    const vapid = createVapid({ AUTH_SECRET: secret, APP_URL: "https://devidian.example.com" });
    expect(createVapid({ AUTH_SECRET: secret, APP_URL: "http://localhost:3000" })).toEqual({
      ...vapid,
      subject: "mailto:devidian@localhost",
    });
    const request = generateRequestDetails(deviceAt("one"), "Hi", { vapidDetails: vapid });
    expect(request.headers).toMatchObject({ "Content-Encoding": "aes128gcm" });
    expect(String(request.headers.Authorization)).toContain(`k=${vapid.publicKey}`);
  });
});
