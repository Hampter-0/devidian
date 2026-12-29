import { apiToken, eq } from "@devidian/db";
import type { ApiToken, CreatedApiToken } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  notificationsFixture,
  type NotificationsFixture,
  type TestUser,
} from "../../testing/notifications-fixture.js";
import { addUser } from "../../testing/members-fixture.js";

let fixture: NotificationsFixture;

const TOKENS = "/api/api-tokens";

async function make(changes: object = {}, actor: TestUser = fixture.jane) {
  const input = { name: "Hampter script", access: "write", days: 90, ...changes };
  const made = await fixture.call(actor, "POST", TOKENS, input);
  expect(made.statusCode).toBe(201);
  return made.json<CreatedApiToken>();
}

type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

function use(secret: string, method: Method, url: string, payload?: object, cookie = "") {
  const headers = { authorization: `Bearer ${secret}`, cookie };
  return fixture.app.inject({ method, url, headers, payload });
}

const list = async (actor: TestUser) =>
  (await fixture.call(actor, "GET", TOKENS)).json<ApiToken[]>();

beforeEach(async () => {
  fixture = await notificationsFixture();
});

afterEach(async () => {
  await fixture.app.close();
});

describe("API tokens", () => {
  it("are shown once, kept as a hash, and told about by email", async () => {
    const { token, secret } = await make({ name: "<b>Hampter</b>" });
    expect(secret).toMatch(/^dvd_[0-9a-f]{64}$/);
    expect(token).toMatchObject({ access: "write", ending: secret.slice(-4), lastUsedAt: null });
    expect(await list(fixture.jane)).toEqual([token]);
    const [row] = await fixture.db.select().from(apiToken);
    expect(JSON.stringify(row)).not.toContain(secret);
    expect(fixture.emails).toHaveLength(1);
    expect(fixture.emails[0]?.to).toBe(fixture.jane.email);
    expect(fixture.emails[0]?.html).toContain("&lt;b&gt;Hampter&lt;/b&gt;");
  });

  it("work as the person who made them, until they are deleted", async () => {
    const { token, secret } = await make({}, fixture.john);
    const made = await use(secret, "POST", "/api/projects/DEV/tasks", { title: "Feed it" });
    expect(made.statusCode).toBe(201);
    expect(made.json()).toMatchObject({ createdById: fixture.john.id });
    expect((await list(fixture.john))[0]?.lastUsedAt).not.toBeNull();

    const url = `${TOKENS}/${token.id}`;
    expect((await fixture.call(fixture.jane, "DELETE", url)).statusCode).toBe(404);
    expect((await fixture.call(fixture.john, "DELETE", url)).statusCode).toBe(204);
    const refused = await use(secret, "GET", "/api/projects");
    expect(refused.statusCode).toBe(401);
    expect(refused.headers["www-authenticate"]).toBe("Bearer");
  });

  it("stop working when their time is over", async () => {
    const { token, secret } = await make({ days: 30 });
    expect((await use(secret, "GET", "/api/projects")).statusCode).toBe(200);
    await fixture.db
      .update(apiToken)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(apiToken.id, token.id));
    expect((await use(secret, "GET", "/api/projects")).statusCode).toBe(401);
    expect((await make({ days: null })).token.expiresAt).toBeNull();
  });

  it("can only read when that is what they are for", async () => {
    const { secret } = await make({ access: "read" });
    expect((await use(secret, "GET", "/api/projects/DEV/tasks")).statusCode).toBe(200);
    const refused = await use(secret, "POST", "/api/projects/DEV/tasks", { title: "Feed it" });
    expect(refused.statusCode).toBe(403);
    expect(refused.json()).toEqual({ message: "This token can only read" });
  });

  it("stay away from accounts, members, access and where things are sent", async () => {
    const { secret } = await make();
    const closed: [Method, string][] = [
      ["GET", TOKENS],
      ["POST", TOKENS],
      ["GET", "/api/account/sessions"],
      ["POST", "/api/account/password"],
      ["POST", "/api/account/email"],
      ["POST", "/api/members"],
      ["POST", "/api/teams"],
      ["GET", "/api/invites"],
      ["GET", "/api/backups"],
      ["PATCH", "/api/workspace"],
      ["GET", "/api/webhooks"],
      ["GET", "/api/projects/DEV/webhooks"],
      ["PUT", "/api/projects/DEV/access"],
      ["POST", "/api/vault/shares"],
      ["GET", "/api/calendar-feed"],
      ["GET", "/api/chat/rooms"],
      ["GET", "/api/auth/get-session"],
    ];
    for (const [method, url] of closed) {
      // Being signed in as well makes no difference.
      const { statusCode } = await use(secret, method, url, undefined, fixture.jane.cookie);
      expect([method, url, statusCode]).toEqual([method, url, 403]);
    }
    expect((await use(secret, "GET", "/api/members")).statusCode).toBe(200);
  });

  it("never do more than their owner can now", async () => {
    const { secret } = await make({}, fixture.john);
    const access = { memberIds: [fixture.jane.id] };
    await fixture.call(fixture.jane, "PUT", "/api/projects/DEV/access", access);
    expect((await use(secret, "GET", "/api/projects/DEV/tasks")).statusCode).toBe(404);
  });

  it("aren't for guests, and need a good name and time", async () => {
    const guest = await addUser(fixture, "Jack Doe", "guest");
    expect((await fixture.call(guest, "GET", TOKENS)).statusCode).toBe(403);
    for (const changes of [{ name: " " }, { days: 31 }, { access: "admin" }]) {
      const input = { name: "Script", access: "read", days: 30, ...changes };
      expect((await fixture.call(fixture.jane, "POST", TOKENS, input)).statusCode).toBe(400);
    }
  });

  it("leave other kinds of authorization alone", async () => {
    const headers = { authorization: "Basic aGFtcHRlcjpoYW1wdGVy", cookie: fixture.jane.cookie };
    const answer = await fixture.app.inject({ url: "/api/projects", headers });
    expect(answer.statusCode).toBe(200);
  });
});
