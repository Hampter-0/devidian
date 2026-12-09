import { describe, expect, it } from "vitest";
import { parseEnv } from "../../config/env.js";
import { buildServer } from "../../server.js";
import type { HealthRepository } from "./health.repository.js";
import { createHealthService } from "./health.service.js";

const env = parseEnv({
  NODE_ENV: "test",
  LOG_LEVEL: "silent",
  DATABASE_URL: "postgres://localhost:5432/devidian",
});

function buildTestServer(repository: HealthRepository) {
  return buildServer(env, { health: createHealthService(repository) });
}

describe("GET /health", () => {
  it("responds 200 when the database is up", async () => {
    const app = await buildTestServer({ pingDatabase: () => Promise.resolve() });

    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(200);
    expect(response.json<unknown>()).toEqual({ status: "ok", database: "up" });
    await app.close();
  });

  it("responds 503 when the database is down", async () => {
    const app = await buildTestServer({
      pingDatabase: () => Promise.reject(new Error("connection refused")),
    });

    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(503);
    expect(response.json<unknown>()).toEqual({ status: "degraded", database: "down" });
    await app.close();
  });
});
