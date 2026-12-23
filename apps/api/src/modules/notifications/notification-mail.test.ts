import type { Task } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  notificationsFixture,
  type NotificationsFixture,
} from "../../testing/notifications-fixture.js";

let fixture: NotificationsFixture;
let task: Task;

const later = (minutes: number) => new Date(Date.now() + minutes * 60_000);

beforeEach(async () => {
  fixture = await notificationsFixture();
  task = await fixture.addTask("Feed the hampter", { assigneeIds: [fixture.john.id] });
});

afterEach(async () => {
  await fixture.app.close();
});

function unsubscribe(url: string, headers = {}, payload = "") {
  const { pathname, search } = new URL(url);
  const path = pathname.replace("/api", "");
  return fixture.app.inject({ method: "POST", url: `/api${path}${search}`, headers, payload });
}

// Whatever is waiting goes out first, so a test only sees its own email.
async function flush() {
  await fixture.sendMail(later(60));
  fixture.emails.length = 0;
}

describe("notification emails", () => {
  it("go out at once for a task you get, and only once", async () => {
    const { sendMail, emails, john } = fixture;
    await sendMail();
    await sendMail();
    expect(emails).toHaveLength(1);
    expect(emails[0]).toMatchObject({
      to: john.email,
      subject: "Feed the hampter · Jane Doe assigned this task to you",
    });
    expect(emails[0]?.text).toContain("/tasks/DEV-1");
    expect(emails[0]?.text).toContain("Stop emails about tasks you get");
  });

  it("bundle comments and other updates", async () => {
    const { sendMail, emails, jane, comment, change } = fixture;
    await flush();
    await comment(jane, task, "The **wheel** <b>broke</b>");
    await comment(jane, task, "See [this](https://example.com)");
    await change(jane, task, { dueDate: "2027-01-20" });
    await sendMail(later(1));
    expect(emails).toEqual([]);
    await sendMail(later(16));
    expect(emails).toHaveLength(1);
    expect(emails[0]?.subject).toBe("3 updates from Hampter Inc");
    expect(emails[0]?.html).toContain("The wheel &lt;b&gt;broke&lt;/b&gt;");
    expect(emails[0]?.text).toContain("> See this");
    expect(emails[0]?.text).toContain("changed the due date to Wed 20 Jan");
  });

  it("skip what you read in the app already", async () => {
    const { sendMail, emails, john, call, inbox } = fixture;
    const ids = (await inbox(john)).map(({ id }) => id);
    await call(john, "PATCH", "/api/inbox", { ids, read: true });
    await sendMail();
    expect(emails).toEqual([]);
  });

  it("wait until you can be disturbed", async () => {
    const { sendMail, emails, john, settings, comment, jane } = fixture;
    await settings(john, {
      quiet: { hours: false, from: "18:00", until: "08:00", daysOff: [0, 1, 2, 3, 4, 5, 6] },
    });
    await comment(jane, task, "Hi");
    await sendMail(later(60));
    expect(emails).toEqual([]);
    await settings(john, {
      quiet: { hours: false, from: "18:00", until: "08:00", daysOff: [] },
    });
    await sendMail(later(61));
    expect(emails.map(({ subject }) => subject)).toEqual(["2 updates from Hampter Inc"]);
  });

  it("can be the only place, or none", async () => {
    const { sendMail, emails, john, jane, settings, comment, inbox } = fixture;
    await flush();
    await settings(john, {
      channels: { commented: { app: false, email: true }, mentioned: { app: false, email: false } },
    });
    const before = await inbox(john);
    await comment(jane, task, "Only by email");
    await comment(jane, task, "Hi @John Doe", [john.id]);
    expect(await inbox(john)).toEqual(before);
    await sendMail(later(16));
    expect(emails).toHaveLength(1);
    expect(emails[0]?.text).toContain("Only by email");
    expect(emails[0]?.text).not.toContain("Hi @John Doe");
  });

  it("put the reminders of one morning in one email", async () => {
    const { sendMail, emails, john, addTask, services } = fixture;
    for (const title of ["Clean the cage", "Buy hay"]) {
      await addTask(title, { dueDate: "2027-01-20", assigneeIds: [john.id] });
    }
    await flush();
    await services.reminders.run(new Date("2027-01-19T07:59:00Z"));
    await services.reminders.run(new Date("2027-01-19T08:00:00Z"));
    await sendMail(new Date("2027-01-19T08:00:00Z"));
    expect(emails.map(({ subject }) => subject)).toEqual(["2 reminders from Hampter Inc"]);
    expect(emails[0]?.text).toContain("Reminder: due tomorrow");
  });
});

describe("unsubscribing", () => {
  function linkIn(text: string | undefined, label: string) {
    const link = text?.split("\n").find((line) => line.startsWith(label));
    return link?.slice(link.indexOf("http")) ?? "";
  }

  it("stops one kind, or everything, without signing in", async () => {
    const { sendMail, emails, john, jane, comment, addTask } = fixture;
    await sendMail();
    const text = emails[0]?.text;
    const one = await unsubscribe(linkIn(text, "Stop emails about"));
    expect(one.statusCode).toBe(204);
    await flush();
    await addTask("Clean the cage", { assigneeIds: [john.id] });
    await comment(jane, task, "Hi");
    await sendMail(later(16));
    expect(emails.map(({ subject }) => subject)).toEqual(["Feed the hampter · Jane Doe commented"]);

    await unsubscribe(linkIn(text, "Stop all"));
    await flush();
    await comment(jane, task, "Hi again");
    await sendMail(later(32));
    expect(emails).toEqual([]);
  });

  it("works with the button of a mail client and refuses made-up links", async () => {
    const { sendMail, emails, john, call } = fixture;
    await sendMail();
    const url = emails[0]?.headers?.["List-Unsubscribe"]?.slice(1, -1) ?? "";
    const type = { "content-type": "application/x-www-form-urlencoded" };
    const response = await unsubscribe(url, type, "List-Unsubscribe=One-Click");
    expect(response.statusCode).toBe(204);
    const settings = (await call(john, "GET", "/api/notification-settings")).json<object>();
    expect(settings).toMatchObject({ settings: { email: false } });
    const fake = await unsubscribe(url.replace(john.id, fixture.jane.id));
    expect(fake.statusCode).toBe(400);
  });
});
