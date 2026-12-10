import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestServer } from "../../testing/test-server.js";
import { createUserWithPassword } from "./auth.service.js";

const credentials = { email: "jane@example.com", password: "correct-horse-battery" };
let app: FastifyInstance;

function signIn(password: string) {
  return app.inject({
    method: "POST",
    url: "/api/auth/sign-in/email",
    payload: { email: credentials.email, password },
  });
}

function sessionCookie(setCookie: string | string[] | undefined) {
  const cookies = [setCookie ?? []].flat();
  const session = cookies.find((cookie) => cookie.includes("session_token="));
  return session?.split(";")[0] ?? "";
}

beforeEach(async () => {
  const server = await createTestServer();
  app = server.app;
  await createUserWithPassword(server.services.auth, { name: "Jane Doe", ...credentials });
});

afterEach(async () => {
  await app.close();
});

describe("auth", () => {
  it("signs in with email and password and returns the session", async () => {
    const response = await signIn(credentials.password);
    expect(response.statusCode).toBe(200);

    const cookie = sessionCookie(response.headers["set-cookie"]);
    const session = await app.inject({
      method: "GET",
      url: "/api/auth/get-session",
      headers: { cookie },
    });

    expect(session.json<{ user: { email: string } }>().user.email).toBe(credentials.email);
  });

  it("rejects a wrong password", async () => {
    const response = await signIn("wrong-password-123");

    expect(response.statusCode).toBe(401);
    expect(response.headers["set-cookie"]).toBeUndefined();
  });

  it("does not allow open sign-up", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/auth/sign-up/email",
      payload: { name: "John Doe", email: "john@example.com", password: "another-password-1" },
    });

    expect(response.statusCode).toBe(400);
  });

  it("ends the session on sign-out", async () => {
    const cookie = sessionCookie((await signIn(credentials.password)).headers["set-cookie"]);

    await app.inject({ method: "POST", url: "/api/auth/sign-out", headers: { cookie } });
    const session = await app.inject({
      method: "GET",
      url: "/api/auth/get-session",
      headers: { cookie },
    });

    expect(session.json<unknown>()).toBeNull();
  });
});
