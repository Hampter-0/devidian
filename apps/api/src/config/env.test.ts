import { describe, expect, it } from "vitest";
import { parseEnv } from "./env.js";

const DATABASE_URL = "postgres://devidian:devidian@localhost:5432/devidian";

describe("parseEnv", () => {
  it("applies defaults", () => {
    const env = parseEnv({ DATABASE_URL });

    expect(env).toEqual({
      NODE_ENV: "development",
      HOST: "0.0.0.0",
      PORT: 3000,
      LOG_LEVEL: "info",
      DATABASE_URL,
    });
  });

  it("reads the port as a number", () => {
    expect(parseEnv({ DATABASE_URL, PORT: "8080" }).PORT).toBe(8080);
  });

  it("rejects an invalid port", () => {
    expect(() => parseEnv({ DATABASE_URL, PORT: "not-a-port" })).toThrow(/PORT/);
  });

  it("requires a postgres database url", () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
    expect(() => parseEnv({ DATABASE_URL: "mysql://localhost/devidian" })).toThrow(/DATABASE_URL/);
  });
});
