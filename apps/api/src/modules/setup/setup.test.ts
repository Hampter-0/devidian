import { user, workspace, type Database } from "@devidian/db";
import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestServer, testEnv } from "../../testing/test-server.js";

const SETUP_TOKEN = "hampter-setup-code";
const input = {
  code: SETUP_TOKEN,
  workspaceName: "Acme",
  name: "Jane Doe",
  email: "Jane@Example.com",
  password: "correct-horse-battery",
};

let app: FastifyInstance;
let db: Database;

function postSetup(payload: object) {
  return app.inject({ method: "POST", url: "/api/setup", payload });
}

beforeEach(async () => {
  const server = await createTestServer({}, { ...testEnv, SETUP_TOKEN });
  app = server.app;
  db = server.db;
});

afterEach(async () => {
  await app.close();
});

describe("setup", () => {
  it("reports that setup is required on a fresh install", async () => {
    const response = await app.inject({ method: "GET", url: "/api/setup" });

    expect(response.json<unknown>()).toEqual({ required: true });
  });

  it("checks the setup code", async () => {
    const valid = await app.inject({
      method: "POST",
      url: "/api/setup/verify",
      payload: { code: SETUP_TOKEN },
    });
    const invalid = await app.inject({
      method: "POST",
      url: "/api/setup/verify",
      payload: { code: "wrong-code" },
    });

    expect(valid.statusCode).toBe(204);
    expect(invalid.statusCode).toBe(401);
  });

  it("creates the workspace and an owner who can sign in", async () => {
    const response = await postSetup(input);
    expect(response.statusCode).toBe(201);

    const [owner] = await db.select().from(user);
    const [created] = await db.select().from(workspace);
    expect(owner).toMatchObject({ email: "jane@example.com", role: "owner" });
    expect(created?.name).toBe("Acme");

    const signIn = await app.inject({
      method: "POST",
      url: "/api/auth/sign-in/email",
      payload: { email: "jane@example.com", password: input.password },
    });
    expect(signIn.statusCode).toBe(200);
  });

  it("rejects a wrong code without creating anything", async () => {
    const response = await postSetup({ ...input, code: "wrong-code" });

    expect(response.statusCode).toBe(401);
    expect(await db.select().from(workspace)).toHaveLength(0);
  });

  it("rejects invalid input", async () => {
    const response = await postSetup({ ...input, password: "short" });

    expect(response.statusCode).toBe(400);
  });

  it("is closed for good once setup is complete", async () => {
    await postSetup(input);

    const status = await app.inject({ method: "GET", url: "/api/setup" });
    const again = await postSetup({ ...input, email: "john@example.com" });

    expect(status.json<unknown>()).toEqual({ required: false });
    expect(again.statusCode).toBe(404);
    expect(await db.select().from(user)).toHaveLength(1);
  });
});
