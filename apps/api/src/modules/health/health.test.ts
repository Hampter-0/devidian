import { afterAll, describe, expect, it } from "vitest";
import { parseEnv } from "../../config/env.js";
import { buildServer } from "../../server.js";

const app = buildServer(parseEnv({ NODE_ENV: "test", LOG_LEVEL: "silent" }));

afterAll(async () => {
  await app.close();
});

describe("GET /health", () => {
  it("responds with ok", async () => {
    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(200);
    expect(response.json<unknown>()).toEqual({ status: "ok" });
  });
});
