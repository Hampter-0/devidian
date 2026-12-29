import { eq, session, user } from "@devidian/db";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { fakePasskey } from "../../testing/fake-passkey.js";
import { addUser, cookieHeader } from "../../testing/members-fixture.js";
import { createTestServer, testEnv } from "../../testing/test-server.js";

type Someone = Awaited<ReturnType<typeof addUser>>;

let server: Awaited<ReturnType<typeof createTestServer>>;
let jane: Someone;
let phone: ReturnType<typeof fakePasskey>;

function call(cookie: string, method: "GET" | "POST", path: string, payload?: object) {
  const headers = { cookie, origin: testEnv.APP_URL };
  return server.app.inject({ method, url: `/api/auth/passkey/${path}`, headers, payload });
}

async function challengeFor(cookie: string, path: string) {
  const response = await call(cookie, "GET", path);
  const own = cookieHeader(response.headers["set-cookie"]);
  const { challenge = "" } = response.json<{ challenge?: string }>();
  return {
    status: response.statusCode,
    challenge,
    cookie: [cookie, own].filter(Boolean).join("; "),
  };
}

async function add(who: Someone, device = phone) {
  const { challenge, cookie } = await challengeFor(who.cookie, "generate-register-options");
  return call(cookie, "POST", "verify-registration", {
    response: device.create(challenge),
    name: "Phone",
  });
}

async function signInWith(device = phone) {
  const { challenge, cookie } = await challengeFor("", "generate-authenticate-options");
  const response = device.get(challenge);
  return call(cookie, "POST", "verify-authentication", { response });
}

const list = async (who: Someone) =>
  (await call(who.cookie, "GET", "list-user-passkeys")).json<{ id: string; name: string }[]>();

beforeEach(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "member");
  phone = fakePasskey(testEnv.APP_URL);
});
afterEach(async () => {
  await server.app.close();
});

describe("a passkey", () => {
  it("signs its owner in, also with two-step verification", async () => {
    await add(jane);
    await server.db.update(user).set({ twoFactorEnabled: true }).where(eq(user.id, jane.id));

    const response = await signInWith();
    const me = await server.app.inject({
      method: "GET",
      url: "/api/auth/get-session",
      headers: { cookie: cookieHeader(response.headers["set-cookie"]) },
    });

    expect(response.statusCode).toBe(200);
    expect(me.json<{ user: { email: string } }>().user.email).toBe(jane.email);
    expect((await list(jane)).map(({ name }) => name)).toEqual(["Phone"]);
  });

  it("is told about by email, coming and going", async () => {
    await add(jane);
    const [added] = await list(jane);
    await call(jane.cookie, "POST", "delete-passkey", { id: added?.id });

    expect(server.emails.map(({ subject }) => subject)).toEqual([
      expect.stringContaining("A passkey was added"),
      expect.stringContaining("A passkey was removed"),
    ]);
    expect((await signInWith()).statusCode).toBe(401);
  });

  it("can only be added soon after signing in", async () => {
    const yesterday = new Date(Date.now() - 25 * 60 * 60 * 1000);
    await server.db.update(session).set({ createdAt: yesterday });

    const { status } = await challengeFor(jane.cookie, "generate-register-options");
    const stranger = await challengeFor("", "generate-register-options");

    expect([status, stranger.status]).toEqual([403, 401]);
  });

  it("can't be removed by someone else", async () => {
    const john = await addUser(server, "John Doe", "admin");
    await add(jane);
    const [added] = await list(jane);

    const response = await call(john.cookie, "POST", "delete-passkey", { id: added?.id });

    expect(response.statusCode).toBe(401);
    expect(await list(jane)).toHaveLength(1);
  });

  it("isn't taken from another site, unchecked or twice", async () => {
    await add(jane);
    const { challenge, cookie } = await challengeFor("", "generate-authenticate-options");
    const answer = { response: phone.get(challenge) };
    const first = await call(cookie, "POST", "verify-authentication", answer);
    const again = await call(cookie, "POST", "verify-authentication", answer);
    phone.checksPerson = false;
    const unchecked = await signInWith();
    phone.checksPerson = true;
    phone.origin = "https://example.org";
    const elsewhere = await signInWith();

    expect(first.statusCode).toBe(200);
    expect([again, unchecked, elsewhere].map(({ statusCode }) => statusCode)).toEqual([
      400, 400, 400,
    ]);
  });
});
