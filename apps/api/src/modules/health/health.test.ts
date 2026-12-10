import { afterEach, describe, expect, it } from "vitest";
import { createTestServer } from "../../testing/test-server.js";
import type { HealthRepository } from "./health.repository.js";
import { createHealthService } from "./health.service.js";

let close: (() => Promise<void>) | undefined;

async function serverWith(repository: HealthRepository) {
  const { app } = await createTestServer({ health: createHealthService(repository) });
  close = () => app.close();
  return app;
}

afterEach(async () => {
  await close?.();
});

describe("GET /health", () => {
  it("responds 200 when the database is up", async () => {
    const app = await serverWith({ pingDatabase: () => Promise.resolve() });

    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(200);
    expect(response.json<unknown>()).toEqual({ status: "ok", database: "up" });
  });

  it("responds 503 when the database is down", async () => {
    const app = await serverWith({
      pingDatabase: () => Promise.reject(new Error("connection refused")),
    });

    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(503);
    expect(response.json<unknown>()).toEqual({ status: "degraded", database: "down" });
  });
});
