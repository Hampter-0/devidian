import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Email } from "../email/mailer.js";
import { createTestServer } from "../../testing/test-server.js";
import { createUserWithPassword } from "./auth.service.js";

const user = { name: "Jane Doe", email: "jane@example.com", password: "correct-horse-battery" };
const newPassword = "a-brand-new-password";

let app: FastifyInstance;
let emails: Email[];

function post(url: string, payload: object, cookie = "") {
  return app.inject({ method: "POST", url, payload, headers: { cookie } });
}

function signIn(password: string) {
  return post("/api/auth/sign-in/email", { email: user.email, password });
}

async function requestReset(email = user.email) {
  await post("/api/auth/request-password-reset", { email });
  const link = /https?:\/\/\S+reset-password\?token=([\w-]+)/.exec(emails[0]?.text ?? "");
  return link?.[1] ?? "";
}

beforeEach(async () => {
  const server = await createTestServer();
  app = server.app;
  emails = server.emails;
  await createUserWithPassword(server.services.auth, user);
});

afterEach(async () => {
  await app.close();
});

describe("password reset", () => {
  it("emails a reset link to the web app", async () => {
    const token = await requestReset();

    expect(emails[0]?.to).toBe(user.email);
    expect(emails[0]?.subject).toBe("Reset your Devidian password");
    expect(emails[0]?.html).toContain(`/reset-password?token=${token}`);
    expect(token).not.toBe("");
  });

  it("sets the new password, signs out other sessions and sends a notice", async () => {
    const cookie = (await signIn(user.password)).headers["set-cookie"];
    const token = await requestReset();

    const reset = await post("/api/auth/reset-password", { token, newPassword });
    const session = await app.inject({
      method: "GET",
      url: "/api/auth/get-session",
      headers: { cookie: [cookie ?? []].flat().join("; ") },
    });

    expect(reset.statusCode).toBe(200);
    expect(session.json<unknown>()).toBeNull();
    expect((await signIn(user.password)).statusCode).toBe(401);
    expect((await signIn(newPassword)).statusCode).toBe(200);
    expect(emails.map((email) => email.subject)).toContain("Your Devidian password was changed");
  });

  it("does not reveal whether an email address has an account", async () => {
    const response = await post("/api/auth/request-password-reset", {
      email: "nobody@example.com",
    });

    expect(response.statusCode).toBe(200);
    expect(emails).toHaveLength(0);
  });

  it("rejects an unknown or reused token", async () => {
    const token = await requestReset();
    await post("/api/auth/reset-password", { token, newPassword });

    const reused = await post("/api/auth/reset-password", {
      token,
      newPassword: "yet-another-one",
    });

    expect(reused.statusCode).toBe(400);
  });
});
