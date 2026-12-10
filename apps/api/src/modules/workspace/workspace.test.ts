import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestServer, testEnv } from "../../testing/test-server.js";
import type { Services } from "../../services.js";
import { createUserWithPassword } from "../auth/auth.service.js";

const SETUP_TOKEN = "hampter-setup-code";
const owner = { email: "jane@example.com", password: "correct-horse-battery" };
const member = { email: "john@example.com", password: "another-horse-battery" };
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

let app: FastifyInstance;
let services: Services;

async function cookieFor(credentials: { email: string; password: string }) {
  const response = await app.inject({
    method: "POST",
    url: "/api/auth/sign-in/email",
    payload: credentials,
  });
  const cookies = [response.headers["set-cookie"] ?? []].flat();
  return cookies.find((cookie) => cookie.includes("session_token="))?.split(";")[0] ?? "";
}

function uploadLogo(cookie: string, body: Buffer, contentType = "image/png") {
  return app.inject({
    method: "PUT",
    url: "/api/workspace/logo",
    headers: { cookie, "content-type": contentType },
    payload: body,
  });
}

beforeEach(async () => {
  const server = await createTestServer({}, { ...testEnv, SETUP_TOKEN });
  app = server.app;
  services = server.services;
  await app.inject({
    method: "POST",
    url: "/api/setup",
    payload: { code: SETUP_TOKEN, workspaceName: "Company", name: "Jane Doe", ...owner },
  });
  await createUserWithPassword(services.auth, { name: "John Doe", ...member });
});

afterEach(async () => {
  await app.close();
});

describe("workspace", () => {
  it("returns the name and no logo by default", async () => {
    const response = await app.inject({ method: "GET", url: "/api/workspace" });

    expect(response.json<unknown>()).toEqual({ name: "Company", logoUrl: null });
  });

  it("lets an owner rename the workspace", async () => {
    const response = await app.inject({
      method: "PATCH",
      url: "/api/workspace",
      headers: { cookie: await cookieFor(owner) },
      payload: { name: "Hampter Inc" },
    });

    expect(response.json<{ name: string }>().name).toBe("Hampter Inc");
  });

  it("blocks members and signed-out visitors", async () => {
    const signedOut = await app.inject({
      method: "PATCH",
      url: "/api/workspace",
      payload: { name: "Nope" },
    });
    const asMember = await uploadLogo(await cookieFor(member), png);

    expect(signedOut.statusCode).toBe(401);
    expect(asMember.statusCode).toBe(403);
  });

  it("uploads, serves and removes a logo", async () => {
    const cookie = await cookieFor(owner);

    const uploaded = await uploadLogo(cookie, png);
    const { logoUrl } = uploaded.json<{ logoUrl: string }>();
    const served = await app.inject({ method: "GET", url: logoUrl });
    const removed = await app.inject({
      method: "DELETE",
      url: "/api/workspace/logo",
      headers: { cookie },
    });
    const gone = await app.inject({ method: "GET", url: logoUrl });

    expect(served.headers["content-type"]).toBe("image/png");
    expect(served.rawPayload.equals(png)).toBe(true);
    expect(removed.json<unknown>()).toEqual({ name: "Company", logoUrl: null });
    expect(gone.statusCode).toBe(404);
  });

  it("rejects files that are not images, whatever their content type says", async () => {
    const response = await uploadLogo(await cookieFor(owner), Buffer.from("<html></html>"));

    expect(response.statusCode).toBe(415);
  });

  it("rejects logos over 2 MB", async () => {
    const big = Buffer.concat([png, Buffer.alloc(2 * 1024 * 1024)]);

    const response = await uploadLogo(await cookieFor(owner), big);

    expect(response.statusCode).toBe(413);
  });

  it("does not serve paths outside the upload folder", async () => {
    const response = await app.inject({ method: "GET", url: "/api/workspace/logo/..%2F..%2Fenv" });

    expect(response.statusCode).toBe(404);
  });
});
