import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parseEnv } from "../config/env.js";
import { buildServer } from "../server.js";
import { createHealthService } from "../modules/health/health.service.js";

const webDir = mkdtempSync(join(tmpdir(), "devidian-web-"));

async function buildTestServer() {
  const env = parseEnv({
    NODE_ENV: "test",
    LOG_LEVEL: "silent",
    DATABASE_URL: "postgres://localhost:5432/devidian",
    WEB_DIST_DIR: webDir,
  });
  return buildServer(env, {
    health: createHealthService({ pingDatabase: () => Promise.resolve() }),
  });
}

beforeAll(() => {
  mkdirSync(join(webDir, "assets"));
  writeFileSync(join(webDir, "index.html"), "<!doctype html><title>Devidian</title>");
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

  it("still answers health checks", async () => {
    const app = await buildTestServer();

    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(200);
    await app.close();
  });
});
