import { account, and, eq } from "@devidian/db";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser, PASSWORD, signIn } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;

const NEW_PASSWORD = "hampter-new-password";

let server: Server;
let jane: TestUser;

function changePassword(cookie: string, payload: object) {
  return server.app.inject({
    method: "POST",
    url: "/api/auth/change-password",
    headers: { cookie },
    payload,
  });
}

function setPassword(cookie: string, password: string) {
  return server.app.inject({
    method: "POST",
    url: "/api/account/password",
    headers: { cookie },
    payload: { password, confirmPassword: password },
  });
}

async function isSignedIn(cookie: string) {
  const response = await server.app.inject({
    method: "GET",
    url: "/api/auth/get-session",
    headers: { cookie },
  });
  return response.json<unknown>() !== null;
}

// Signing in again from the test client also sends a "new sign-in" email.
const passwordEmails = () => server.emails.filter((email) => email.subject.includes("password"));

beforeEach(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "member");
});

afterEach(async () => {
  await server.app.close();
});

describe("changing your password", () => {
  it("needs the current password", async () => {
    const response = await changePassword(jane.cookie, {
      currentPassword: "wrong-password",
      newPassword: NEW_PASSWORD,
    });

    expect(response.statusCode).toBe(400);
    expect(server.emails).toHaveLength(0);
  });

  it("changes it and emails you", async () => {
    const response = await changePassword(jane.cookie, {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
    });

    expect(response.statusCode).toBe(200);
    expect(await signIn(server.app, jane.email, NEW_PASSWORD)).not.toBe("");
    expect(passwordEmails().map((email) => email.to)).toEqual([jane.email]);
  });

  it("can sign out your other devices", async () => {
    const laptop = await signIn(server.app, jane.email);

    await changePassword(jane.cookie, {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
      revokeOtherSessions: true,
    });

    expect(await isSignedIn(laptop)).toBe(false);
  });
});

describe("setting a password for a GitHub-only account", () => {
  beforeEach(async () => {
    await server.db
      .delete(account)
      .where(and(eq(account.userId, jane.id), eq(account.providerId, "credential")));
  });

  it("adds email and password sign-in", async () => {
    expect((await setPassword(jane.cookie, NEW_PASSWORD)).statusCode).toBe(204);

    expect(await signIn(server.app, jane.email, NEW_PASSWORD)).not.toBe("");
    expect(passwordEmails()).toHaveLength(1);
  });

  it("refuses when you already have a password", async () => {
    await setPassword(jane.cookie, NEW_PASSWORD);

    expect((await setPassword(jane.cookie, "another-password")).statusCode).toBe(409);
  });
});
