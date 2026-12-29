import { DEFAULT_NOTIFICATION_SETTINGS, type NotificationSettingsPage } from "@devidian/shared";
import { eq, user } from "@devidian/db";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  notificationsFixture,
  type NotificationsFixture,
} from "../../testing/notifications-fixture.js";

let fixture: NotificationsFixture;
const own = "/api/notification-settings";
const workspace = "/api/workspace/notification-settings";

beforeEach(async () => {
  fixture = await notificationsFixture();
});

afterEach(async () => {
  await fixture.app.close();
});

describe("notification settings", () => {
  it("follow the workspace until you choose something yourself", async () => {
    const { jane, john, call } = fixture;
    const before = (await call(john, "GET", own)).json<NotificationSettingsPage>();
    expect(before).toEqual({ settings: DEFAULT_NOTIFICATION_SETTINGS, changed: false, mail: true });

    const appOnly = { app: true, email: false, push: false };
    await call(john, "PATCH", own, { channels: { assigned: appOnly } });
    await call(jane, "PATCH", workspace, {
      reminderTime: "08:00",
      channels: { assigned: { app: false, email: true }, due: appOnly },
    });
    const after = (await call(john, "GET", own)).json<NotificationSettingsPage>();
    expect(after.changed).toBe(true);
    expect(after.settings).toMatchObject({
      reminderTime: "08:00",
      channels: { assigned: appOnly, due: appOnly, mentioned: { app: true, email: true } },
    });

    const reset = (await call(john, "DELETE", own)).json<NotificationSettingsPage>();
    expect(reset.changed).toBe(false);
    expect(reset.settings.channels.assigned).toEqual({
      app: false,
      email: true,
      push: true,
    });
    await call(jane, "DELETE", workspace);
    expect((await call(john, "GET", own)).json()).toEqual(before);
  });

  it("only let admins change the workspace", async () => {
    const { john, call } = fixture;
    expect((await call(john, "GET", workspace)).statusCode).toBe(403);
    expect((await call(john, "PATCH", workspace, { email: false })).statusCode).toBe(403);
    expect((await call(john, "PATCH", own, { reminderTime: "9 uur" })).statusCode).toBe(400);
  });

  it("use the time zone of the browser for who didn't pick one", async () => {
    const { john, call, db, services, addTask, inbox } = fixture;
    await db.update(user).set({ timezone: null }).where(eq(user.id, john.id));
    const url = `${own}/timezone`;
    expect((await call(john, "PUT", url, { timezone: "Mars" })).statusCode).toBe(400);
    expect((await call(john, "PUT", url, { timezone: "Asia/Tokyo" })).statusCode).toBe(204);
    await addTask("Feed the hampter", { dueDate: "2027-01-20", assigneeIds: [john.id] });
    await services.reminders.run(new Date("2027-01-18T23:59:00Z"));
    await services.reminders.run(new Date("2027-01-19T00:00:00Z"));
    expect((await inbox(john)).map(({ kind }) => kind)).toContain("reminder");
  });
});
