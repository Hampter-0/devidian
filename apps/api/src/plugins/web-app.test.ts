import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { workspace } from "@devidian/db";
import { createTestServer, testEnv } from "../testing/test-server.js";

const webDir = mkdtempSync(join(tmpdir(), "devidian-web-"));

async function buildTestServer() {
  const { app } = await createTestServer({}, { ...testEnv, WEB_DIST_DIR: webDir });
  return app;
}

beforeAll(() => {
  mkdirSync(join(webDir, "assets"));
  writeFileSync(join(webDir, "index.html"), "<!doctype html><title>Devidian</title>");
  writeFileSync(join(webDir, "site.webmanifest"), '{"name":"Devidian","icons":[]}');
  writeFileSync(join(webDir, "icon-192.png"), "devidian");
  writeFileSync(join(webDir, "assets", "app-abc123.js"), "console.log(1);");
});

afterAll(() => {
  rmSync(webDir, { recursive: true, force: true });
});

describe("web app", () => {
  it("serves index.html for client-side routes", async () => {
    const app = await buildTestServer();

    const response = await app.inject({ method: "GET", url: "/inbox" });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("<title>Devidian</title>");
    expect(response.headers["cache-control"]).toBe("no-cache");
    await app.close();
  });

  it.each(["/", "/index.html", "/inbox"])("has the name of the workspace in %s", async (url) => {
    const { app, db } = await createTestServer({}, { ...testEnv, WEB_DIST_DIR: webDir });
    await db.insert(workspace).values({ name: "Hampter Inc" });

    const response = await app.inject({ method: "GET", url });
    const manifest = await app.inject({ method: "GET", url: "/site.webmanifest" });
    const icon = await app.inject({ method: "GET", url: "/icon-192.png" });

    expect(response.headers["content-type"]).toContain("text/html");
    expect(response.body).toContain("<title>Hampter Inc</title>");
    expect(manifest.json<{ name: string }>().name).toBe("Hampter Inc");
    expect(icon.body).toBe("devidian");
    await app.close();
  });

  it("caches fingerprinted assets forever", async () => {
    const app = await buildTestServer();

    const response = await app.inject({ method: "GET", url: "/assets/app-abc123.js" });

    expect(response.statusCode).toBe(200);
    expect(response.headers["cache-control"]).toContain("immutable");
    await app.close();
  });

  it("keeps unknown API routes as JSON 404s", async () => {
    const app = await buildTestServer();

    const response = await app.inject({ method: "GET", url: "/api/does-not-exist" });

    expect(response.statusCode).toBe(404);
    expect(response.json<unknown>()).toEqual({ error: "Not Found" });
    await app.close();
  });

  it("doesn't answer with the app when a program looks for a sign-in of its own", async () => {
    const app = await buildTestServer();

    const url = "/.well-known/oauth-protected-resource";
    const response = await app.inject({ method: "GET", url });

    expect(response.statusCode).toBe(404);
    await app.close();
  });

  it("still answers health checks", async () => {
    const app = await buildTestServer();

    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(200);
    await app.close();
  });
});
