import { describe, expect, it } from "vitest";
import { androidConfigFile, serviceAccountFile } from "../testing/firebase-files.js";
import { parseEnv } from "./env.js";

const base64 = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64");

function parse(account: string, app: string) {
  return parseEnv({
    DATABASE_URL: "postgres://devidian:devidian@localhost:5432/devidian",
    AUTH_SECRET: "a".repeat(32),
    FIREBASE_SERVICE_ACCOUNT: account,
    FIREBASE_ANDROID_CONFIG: app,
  });
}

describe("the Firebase files", () => {
  it.each([
    ["as JSON", JSON.stringify],
    ["in base64", base64],
  ])("can be given %s", (_name, write) => {
    const env = parse(write(serviceAccountFile), write(androidConfigFile));
    expect(env.FIREBASE_SERVICE_ACCOUNT).toEqual({
      projectId: "hampter-app",
      email: serviceAccountFile.client_email,
      privateKey: serviceAccountFile.private_key,
    });
    expect(env.FIREBASE_ANDROID_CONFIG).toEqual({
      projectId: "hampter-app",
      senderId: "123456",
      appId: "1:123456:android:abc",
      apiKey: "public-key",
    });
  });

  it("can be left out, but only both", () => {
    expect(parse("", "").FIREBASE_SERVICE_ACCOUNT).toBeUndefined();
    expect(() => parse(base64(serviceAccountFile), "")).toThrow(/Set both/);
    expect(() => parse("", base64(androidConfigFile))).toThrow(/Set both/);
  });

  it("have to belong together and to the app", () => {
    const account = base64({ ...serviceAccountFile, project_id: "another" });
    expect(() => parse(account, base64(androidConfigFile))).toThrow(/of the same project/);
    const app = base64({ ...androidConfigFile, client: [] });
    expect(() => parse(base64(serviceAccountFile), app)).toThrow(/nl\.devidian\.app/);
  });

  it("don't show the key when something is wrong", () => {
    const broken = `${JSON.stringify(serviceAccountFile)}oops`;
    expect(() => parse(broken, "")).toThrow(/contents of the JSON file/);
    expect(() => parse(broken, "")).not.toThrow(/PRIVATE KEY/);
    const cut = JSON.stringify({ ...serviceAccountFile, private_key: "PRIVATE KEY hampter" });
    expect(() => parse(cut, "")).toThrow(/is not a private key/);
    expect(() => parse(cut, "")).not.toThrow(/hampter"/);
  });
});
