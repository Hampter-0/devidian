import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser, cookieHeader, PASSWORD } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";
import { currentTotp } from "../../testing/totp.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;

let server: Server;
let jane: TestUser;

function post(url: string, cookie: string, payload: object = {}) {
  return server.app.inject({ method: "POST", url, headers: { cookie }, payload });
}

// Turning 2FA on replaces the session, like a fresh sign-in would.
function keepNewSession(response: Awaited<ReturnType<typeof post>>) {
  const cookie = cookieHeader(response.headers["set-cookie"]);
  if (cookie) {
    jane = { ...jane, cookie };
  }
  return response;
}

async function enable(method: "totp" | "otp") {
  const response = keepNewSession(
    await post("/api/auth/two-factor/enable", jane.cookie, { password: PASSWORD, method }),
  );
  return response.json<{ totpURI?: string; backupCodes?: string[] }>();
}

async function setUpAuthenticator() {
  const { totpURI = "", backupCodes = [] } = await enable("totp");
  keepNewSession(
    await post("/api/auth/two-factor/verify-totp", jane.cookie, { code: currentTotp(totpURI) }),
  );
  return { totpURI, backupCodes };
}

// Returns the short-lived cookie that lets you enter a code, not a session.
async function startSignIn() {
  const response = await server.app.inject({
    method: "POST",
    url: "/api/auth/sign-in/email",
    payload: { email: jane.email, password: PASSWORD },
  });
  return {
    body: response.json<{ twoFactorRedirect?: boolean; twoFactorMethods?: string[] }>(),
    cookie: cookieHeader(response.headers["set-cookie"]),
  };
}

async function sessionEmail(cookie: string) {
  const response = await server.app.inject({
    method: "GET",
    url: "/api/auth/get-session",
    headers: { cookie },
  });
  return response.json<{ user: { email: string } } | null>()?.user.email;
}

function emailedCode() {
  const email = server.emails.findLast((sent) => sent.subject.includes("sign-in code"));
  return /\b\d{6}\b/.exec(email?.text ?? "")?.[0] ?? "";
}

beforeEach(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "member");
});

afterEach(async () => {
  await server.app.close();
});

describe("two-step verification", () => {
  it("only turns on once the authenticator app proves it works", async () => {
    const { totpURI = "", backupCodes } = await enable("totp");
    const status = () =>
      server.app.inject({
        method: "GET",
        url: "/api/account/two-factor",
        headers: { cookie: jane.cookie },
      });

    expect(totpURI).toMatch(/^otpauth:\/\/totp\//);
    expect(backupCodes).toHaveLength(10);
    expect((await status()).json()).toMatchObject({ authenticator: false });
    expect((await startSignIn()).body.twoFactorRedirect).toBeUndefined();

    keepNewSession(
      await post("/api/auth/two-factor/verify-totp", jane.cookie, { code: currentTotp(totpURI) }),
    );

    expect((await status()).json()).toMatchObject({ authenticator: true });
    expect((await startSignIn()).body).toEqual({
      twoFactorRedirect: true,
      twoFactorMethods: ["totp", "otp"],
    });
  });

  it("signs you in with a code from the authenticator app", async () => {
    const { totpURI } = await setUpAuthenticator();
    const { cookie } = await startSignIn();
    expect(await sessionEmail(cookie)).toBeUndefined();

    const verified = await post("/api/auth/two-factor/verify-totp", cookie, {
      code: currentTotp(totpURI),
    });

    expect(verified.statusCode).toBe(200);
    expect(await sessionEmail(cookieHeader(verified.headers["set-cookie"]))).toBe(jane.email);
  });

  it("signs you in with an emailed code", async () => {
    await enable("otp");
    const { body, cookie } = await startSignIn();
    expect(body.twoFactorMethods).toEqual(["otp"]);

    await post("/api/auth/two-factor/send-otp", cookie);
    const wrong = await post("/api/auth/two-factor/verify-otp", cookie, { code: "000000" });
    const verified = await post("/api/auth/two-factor/verify-otp", cookie, { code: emailedCode() });

    expect(wrong.statusCode).toBe(401);
    expect(verified.statusCode).toBe(200);
    expect(await sessionEmail(cookieHeader(verified.headers["set-cookie"]))).toBe(jane.email);
  });

  it("accepts each backup code only once", async () => {
    const { backupCodes } = await setUpAuthenticator();
    const code = backupCodes[0] ?? "";

    const first = await post(
      "/api/auth/two-factor/verify-backup-code",
      (await startSignIn()).cookie,
      { code },
    );
    const again = await post(
      "/api/auth/two-factor/verify-backup-code",
      (await startSignIn()).cookie,
      { code },
    );

    expect(first.statusCode).toBe(200);
    expect(again.statusCode).toBe(401);
  });

  it("emails you when it's turned off", async () => {
    await setUpAuthenticator();

    const wrong = await post("/api/auth/two-factor/disable", jane.cookie, {
      password: "nope-nope-nope",
    });
    const disabled = await post("/api/auth/two-factor/disable", jane.cookie, {
      password: PASSWORD,
    });

    expect(wrong.statusCode).toBe(400);
    expect(disabled.statusCode).toBe(200);
    const notices = server.emails.filter((email) => !email.subject.startsWith("New sign-in"));
    expect(notices.map((email) => email.subject)).toEqual([
      "Two-step verification is off for your Devidian account",
    ]);
    expect((await startSignIn()).body.twoFactorRedirect).toBeUndefined();
  });
});
