import { account, eq, user, workspace } from "@devidian/db";
import { TWO_FACTOR_NEEDED, type Role } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createUserWithPassword } from "../auth/auth.service.js";
import { addUser, cookieHeader, PASSWORD, signIn } from "../../testing/members-fixture.js";
import { createTestServer, testEnv } from "../../testing/test-server.js";

type TestUser = Awaited<ReturnType<typeof addUser>>;

let server: Awaited<ReturnType<typeof createTestServer>>;
let jane: TestUser;
let john: TestUser;

type Method = "GET" | "POST" | "PUT";

const call = (who: { cookie: string }, method: Method, url: string, payload?: object) =>
  server.app.inject({ method, url, headers: { cookie: who.cookie }, payload });

const setRequired = (who: TestUser, required = true) =>
  call(who, "PUT", "/api/two-factor-policy", { required });

async function withEmailCodes(who: TestUser) {
  const payload = { password: PASSWORD, method: "otp" };
  const response = await call(who, "POST", "/api/auth/two-factor/enable", payload);
  return { ...who, cookie: cookieHeader(response.headers["set-cookie"]) };
}

beforeEach(async () => {
  server = await createTestServer();
  await server.db.insert(workspace).values({ name: "Hampter Inc" });
  jane = await withEmailCodes(await addUser(server, "Jane Doe", "admin"));
  john = await addUser(server, "John Doe", "member");
});

afterEach(async () => {
  await server.app.close();
});

describe("requiring two-step verification", () => {
  it("keeps people out until they have set it up", async () => {
    expect((await call(john, "GET", "/api/projects")).statusCode).toBe(200);
    const saved = await setRequired(jane);
    expect(saved.json()).toEqual({ required: true, missing: ["John Doe"] });

    const refused = await call(john, "GET", "/api/projects");
    expect(refused.statusCode).toBe(403);
    expect(refused.json()).toMatchObject({ code: TWO_FACTOR_NEEDED });
    expect((await call(john, "GET", "/api/account/two-factor")).json()).toEqual({
      authenticator: false,
      emailCodes: true,
      required: true,
    });
    expect((await call(jane, "GET", "/api/projects")).statusCode).toBe(200);

    john = await withEmailCodes(john);

    expect((await call(john, "GET", "/api/projects")).statusCode).toBe(200);
    expect((await call(jane, "GET", "/api/two-factor-policy")).json()).toEqual({
      required: true,
      missing: [],
    });
  });

  it("asks for it again after someone turns it off", async () => {
    await setRequired(jane);
    john = await withEmailCodes(john);
    const off = await call(john, "POST", "/api/auth/two-factor/disable", { password: PASSWORD });
    john = { ...john, cookie: cookieHeader(off.headers["set-cookie"]) };

    expect((await call(john, "GET", "/api/projects")).statusCode).toBe(403);
    await setRequired(jane, false);
    expect((await call(john, "GET", "/api/projects")).statusCode).toBe(200);
  });

  it("stops API tokens of people without it", async () => {
    const input = { name: "Script", access: "read", days: 90 };
    const made = await call(john, "POST", "/api/api-tokens", input);
    const { secret } = made.json<{ secret: string }>();
    const read = () =>
      server.app.inject({
        method: "GET",
        url: "/api/projects",
        headers: { authorization: `Bearer ${secret}` },
      });
    expect((await read()).statusCode).toBe(200);

    await setRequired(jane);
    expect((await read()).statusCode).toBe(403);
    await withEmailCodes(john);
    expect((await read()).statusCode).toBe(200);
  });

  it("leaves accounts without a password alone", async () => {
    await server.db
      .update(account)
      .set({ providerId: "github" })
      .where(eq(account.userId, john.id));

    expect((await setRequired(jane)).json()).toEqual({ required: true, missing: [] });
    expect((await call(john, "GET", "/api/projects")).statusCode).toBe(200);
  });

  it("lets new people choose their password first", async () => {
    await setRequired(jane);
    const { id, email } = await createUserWithPassword(server.services.auth, {
      name: "Jack Doe",
      email: "jack.doe@example.com",
      password: PASSWORD,
    });
    await server.db.update(user).set({ mustChangePassword: true }).where(eq(user.id, id));
    const jack = { cookie: await signIn(server.app, email) };
    const input = { password: "another-long-password", confirmPassword: "another-long-password" };

    const chosen = await call(jack, "POST", "/api/account/first-password", input);

    expect(chosen.statusCode).toBe(204);
  });

  it("only lets admins who have it themselves turn it on", async () => {
    const jack = await addUser(server, "Jack Doe", "owner");
    expect((await setRequired(jack)).statusCode).toBe(409);
    for (const role of ["member", "guest"] satisfies Role[]) {
      const someone = await addUser(server, `Hampter ${role}`, role);
      expect((await setRequired(someone)).statusCode).toBe(403);
      expect((await call(someone, "GET", "/api/two-factor-policy")).statusCode).toBe(403);
    }
    expect((await call(jane, "PUT", "/api/two-factor-policy", {})).statusCode).toBe(400);
  });

  it("says when the server can't email codes", async () => {
    const offline = await createTestServer({}, { ...testEnv, NODE_ENV: "production" });
    const { cookie } = await addUser(offline, "Jane Doe", "owner");
    const status = await offline.app.inject({
      method: "GET",
      url: "/api/account/two-factor",
      headers: { cookie },
    });
    await offline.app.close();

    expect(status.json()).toMatchObject({ emailCodes: false });
  });
});
