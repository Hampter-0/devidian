import type { ActiveSession } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser, cookieHeader, PASSWORD } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;

const PHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

let server: Server;
let jane: TestUser;

async function signInFrom(userAgent: string, cookie = "") {
  const response = await server.app.inject({
    method: "POST",
    url: "/api/auth/sign-in/email",
    headers: { "user-agent": userAgent, cookie },
    payload: { email: jane.email, password: PASSWORD },
  });
  return cookieHeader(response.headers["set-cookie"]);
}

function request(method: "GET" | "POST" | "DELETE", url: string, cookie = jane.cookie) {
  return server.app.inject({ method, url, headers: { cookie } });
}

async function sessions(cookie = jane.cookie) {
  return (await request("GET", "/api/account/sessions", cookie)).json<ActiveSession[]>();
}

const newSignInEmails = () =>
  server.emails.filter((email) => email.subject.startsWith("New sign-in"));

beforeEach(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "member");
});

afterEach(async () => {
  await server.app.close();
});

describe("active sessions", () => {
  it("lists where you're signed in, without tokens", async () => {
    await signInFrom(PHONE);

    const list = await sessions();

    expect(list).toHaveLength(2);
    expect(list.filter((s) => s.current)).toHaveLength(1);
    expect(list.find((s) => !s.current)).toMatchObject({ device: "Safari on iOS", mobile: true });
    expect(JSON.stringify(list)).not.toContain("token");
  });

  it("signs out one other session, but not this one or someone else's", async () => {
    const phone = await signInFrom(PHONE);
    const [phoneSession] = (await sessions()).filter((s) => !s.current);
    const current = (await sessions()).find((s) => s.current);
    const john = await addUser(server, "John Doe", "member");

    expect((await request("DELETE", `/api/account/sessions/${current?.id ?? ""}`)).statusCode).toBe(
      400,
    );
    expect(
      (await request("DELETE", `/api/account/sessions/${phoneSession?.id ?? ""}`, john.cookie))
        .statusCode,
    ).toBe(404);
    expect(
      (await request("DELETE", `/api/account/sessions/${phoneSession?.id ?? ""}`)).statusCode,
    ).toBe(204);
    expect((await request("GET", "/api/account/sessions", phone)).statusCode).toBe(401);
    expect(await sessions()).toHaveLength(1);
  });

  it("signs out everywhere else", async () => {
    await signInFrom(PHONE);
    await signInFrom(PHONE);

    expect((await request("POST", "/api/account/sessions/sign-out-others")).statusCode).toBe(204);

    expect(await sessions()).toHaveLength(1);
  });
});

describe("new sign-in email", () => {
  it("is sent for a new browser, not the first sign-in or a known browser", async () => {
    expect(newSignInEmails()).toHaveLength(0);

    await signInFrom(PHONE);
    await signInFrom(PHONE, jane.cookie);

    expect(newSignInEmails()).toHaveLength(1);
    expect(newSignInEmails()[0]?.text).toContain("Device: Safari on iOS");
  });

  it("waits for the two-step code before sending", async () => {
    const enabled = await server.app.inject({
      method: "POST",
      url: "/api/auth/two-factor/enable",
      headers: { cookie: jane.cookie },
      payload: { password: PASSWORD, method: "otp" },
    });
    expect(enabled.statusCode).toBe(200);

    const challenge = await signInFrom(PHONE);
    expect(newSignInEmails()).toHaveLength(0);
    await request("POST", "/api/auth/two-factor/send-otp", challenge);
    const code = /\b\d{6}\b/.exec(server.emails.at(-1)?.text ?? "")?.[0] ?? "";
    const verified = await server.app.inject({
      method: "POST",
      url: "/api/auth/two-factor/verify-otp",
      headers: { cookie: challenge, "user-agent": PHONE },
      payload: { code },
    });

    expect(verified.statusCode).toBe(200);
    expect(newSignInEmails()).toHaveLength(1);
  });
});
