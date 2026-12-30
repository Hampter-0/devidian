import { describe, expect, it } from "vitest";
import { parseEnv } from "./env.js";

const required = {
  DATABASE_URL: "postgres://devidian:devidian@localhost:5432/devidian",
  AUTH_SECRET: "a".repeat(32),
};

describe("parseEnv", () => {
  it("applies defaults", () => {
    const env = parseEnv(required);

    expect(env).toEqual({
      NODE_ENV: "development",
      HOST: "0.0.0.0",
      PORT: 3000,
      LOG_LEVEL: "info",
      APP_URL: "http://localhost:3000",
      DATA_DIR: "data",
      BACKUP_TIME: "03:00",
      BACKUPS_KEPT: 14,
      MAX_UPLOAD_MB: 100,
      SMTP_PORT: 587,
      ALLOWED_PRIVATE_HOSTS: [],
      DEVIDIAN_CHANNEL: "source",
      ...required,
    });
  });

  it("reads the port as a number", () => {
    expect(parseEnv({ ...required, PORT: "8080" }).PORT).toBe(8080);
  });

  it("rejects an invalid port", () => {
    expect(() => parseEnv({ ...required, PORT: "not-a-port" })).toThrow(/PORT/);
  });

  it("requires a postgres database url", () => {
    expect(() => parseEnv({ AUTH_SECRET: required.AUTH_SECRET })).toThrow(/DATABASE_URL/);
    expect(() => parseEnv({ ...required, DATABASE_URL: "mysql://localhost/devidian" })).toThrow(
      /DATABASE_URL/,
    );
  });

  it("requires a long enough auth secret", () => {
    expect(() => parseEnv({ ...required, AUTH_SECRET: "too-short" })).toThrow(/AUTH_SECRET/);
  });

  it("treats an empty setup token as unset", () => {
    expect(parseEnv({ ...required, SETUP_TOKEN: "" }).SETUP_TOKEN).toBeUndefined();
    expect(() => parseEnv({ ...required, SETUP_TOKEN: "short" })).toThrow(/SETUP_TOKEN/);
  });

  it("reads SMTP settings", () => {
    const env = parseEnv({
      ...required,
      SMTP_HOST: "mail.example.com",
      SMTP_PORT: "465",
      SMTP_USER: "noreply@example.com",
      SMTP_PASSWORD: "p@ss:word/#1",
      SMTP_SECURE: "true",
    });

    expect(env).toMatchObject({
      SMTP_HOST: "mail.example.com",
      SMTP_PORT: 465,
      SMTP_PASSWORD: "p@ss:word/#1",
      SMTP_SECURE: true,
    });
    expect(() => parseEnv({ ...required, SMTP_SECURE: "yes" })).toThrow(/SMTP_SECURE/);
  });

  it("refuses a backup time that isn't one", () => {
    const source = {
      DATABASE_URL: "postgres://localhost/devidian",
      AUTH_SECRET: "test-secret-that-is-at-least-32-characters-long",
      BACKUP_TIME: "25:00",
    };
    expect(() => parseEnv(source)).toThrow(/BACKUP_TIME must be a time/);
    expect(parseEnv({ ...source, BACKUP_TIME: "", BACKUPS_KEPT: "0" })).toMatchObject({
      BACKUP_TIME: "03:00",
      BACKUPS_KEPT: 0,
    });
  });
});
