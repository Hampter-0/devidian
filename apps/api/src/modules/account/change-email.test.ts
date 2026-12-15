import type { SessionUser } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser, PASSWORD, signIn } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;

const NEW_EMAIL = "hampter@example.com";

let server: Server;
let jane: TestUser;

function requestChange(actor: TestUser, newEmail: string, password = PASSWORD) {
  return server.app.inject({
    method: "POST",
    url: "/api/account/email",
    headers: { cookie: actor.cookie },
    payload: { newEmail, password },
  });
}

function confirmationLink() {
  const email = server.emails.find((sent) => sent.to === NEW_EMAIL);
  const match = /\/api\/auth\/verify-email\?\S+/.exec(email?.text ?? "");
  return match?.[0] ?? "";
}

async function currentEmail(actor: TestUser) {
  const response = await server.app.inject({
    method: "GET",
    url: "/api/auth/get-session",
    headers: { cookie: actor.cookie },
  });
  return response.json<{ user: SessionUser }>().user.email;
}

beforeEach(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "member");
});

afterEach(async () => {
  await server.app.close();
});

describe("changing your email", () => {
  it("needs your password", async () => {
    const response = await requestChange(jane, NEW_EMAIL, "not-my-password");

    expect(response.statusCode).toBe(403);
    expect(server.emails).toHaveLength(0);
  });

  it("warns the old address and only switches after the new one is confirmed", async () => {
    expect((await requestChange(jane, NEW_EMAIL)).statusCode).toBe(202);
    expect(server.emails.map((email) => email.to)).toEqual([jane.email, NEW_EMAIL]);
    expect(await currentEmail(jane)).toBe(jane.email);

    const confirmed = await server.app.inject({
      method: "GET",
      url: confirmationLink(),
      headers: { cookie: jane.cookie },
    });

    expect(confirmed.statusCode).toBe(302);
    expect(confirmed.headers.location).toBe("/settings/account?emailChange=done");
    expect(await currentEmail(jane)).toBe(NEW_EMAIL);
    expect(await signIn(server.app, NEW_EMAIL)).not.toBe("");
  });

  it("doesn't reveal that an address already has an account", async () => {
    await addUser(server, "Hampter", "member");

    expect((await requestChange(jane, NEW_EMAIL)).statusCode).toBe(202);
    expect(server.emails.map((email) => email.to)).toEqual([jane.email]);
    expect(await currentEmail(jane)).toBe(jane.email);
  });

  it("can't skip the password check through Better Auth's own endpoint", async () => {
    const response = await server.app.inject({
      method: "POST",
      url: "/api/auth/change-email",
      headers: { cookie: jane.cookie },
      payload: { newEmail: NEW_EMAIL },
    });

    expect(response.statusCode).toBe(404);
    expect(server.emails).toHaveLength(0);
  });
});
