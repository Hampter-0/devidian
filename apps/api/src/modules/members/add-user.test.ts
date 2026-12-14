import type { AddedUser, SessionUser } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser, signIn } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;

let server: Server;
let owner: TestUser;
let admin: TestUser;

const hampter = { name: "Hampter", email: "hampter@example.com", role: "member" };
const newPassword = "my-own-password-123";

function add(actor: TestUser, payload: object) {
  return server.app.inject({
    method: "POST",
    url: "/api/members",
    headers: { cookie: actor.cookie },
    payload,
  });
}

function chooseFirstPassword(cookie: string, password = newPassword) {
  return server.app.inject({
    method: "POST",
    url: "/api/account/first-password",
    headers: { cookie },
    payload: { password, confirmPassword: password },
  });
}

async function sessionUser(cookie: string) {
  const response = await server.app.inject({
    method: "GET",
    url: "/api/auth/get-session",
    headers: { cookie },
  });
  return response.json<{ user: SessionUser }>().user;
}

beforeEach(async () => {
  server = await createTestServer();
  owner = await addUser(server, "Jane Doe", "owner");
  admin = await addUser(server, "John Doe", "admin");
});

afterEach(async () => {
  await server.app.close();
});

describe("adding a user with a temporary password", () => {
  it("creates the account and returns a temporary password once", async () => {
    const response = await add(admin, hampter);
    const { member, temporaryPassword } = response.json<AddedUser>();

    expect(response.statusCode).toBe(201);
    expect(member).toMatchObject({ name: "Hampter", email: hampter.email, role: "member" });
    expect(temporaryPassword).toMatch(/^[a-z2-9]{4}(-[a-z2-9]{4}){3}$/);

    const cookie = await signIn(server.app, hampter.email, temporaryPassword);
    expect((await sessionUser(cookie)).mustChangePassword).toBe(true);
  });

  it("makes the person choose their own password", async () => {
    const { temporaryPassword } = (await add(owner, hampter)).json<AddedUser>();
    const cookie = await signIn(server.app, hampter.email, temporaryPassword);

    expect((await chooseFirstPassword(cookie)).statusCode).toBe(204);
    expect((await sessionUser(cookie)).mustChangePassword).toBe(false);
    expect(await signIn(server.app, hampter.email, newPassword)).toContain("session_token=");
    expect(await signIn(server.app, hampter.email, temporaryPassword)).not.toContain(
      "session_token=",
    );
    expect((await chooseFirstPassword(cookie, "another-password-1")).statusCode).toBe(409);
  });

  it("keeps the usual role rules", async () => {
    expect((await add(admin, { ...hampter, role: "admin" })).statusCode).toBe(403);
    expect((await add(owner, { ...hampter, email: admin.email })).statusCode).toBe(409);
    const member = await addUser(server, "Hampter Two", "member");
    expect((await add(member, hampter)).statusCode).toBe(403);
  });

  it("does not let people with a real password use the first-password shortcut", async () => {
    expect((await chooseFirstPassword(admin.cookie)).statusCode).toBe(409);
  });
});
