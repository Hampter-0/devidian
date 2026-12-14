import type { SessionUser } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;

const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');

let server: Server;
let jane: TestUser;

async function me(actor: TestUser) {
  const response = await server.app.inject({
    method: "GET",
    url: "/api/auth/get-session",
    headers: { cookie: actor.cookie },
  });
  return response.json<{ user: SessionUser }>().user;
}

function upload(actor: TestUser, body: Buffer, contentType: string) {
  return server.app.inject({
    method: "PUT",
    url: "/api/account/avatar",
    headers: { cookie: actor.cookie, "content-type": contentType },
    payload: body,
  });
}

beforeEach(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "member");
});

afterEach(async () => {
  await server.app.close();
});

describe("profile", () => {
  it("updates name and time zone", async () => {
    const response = await server.app.inject({
      method: "PATCH",
      url: "/api/account/profile",
      headers: { cookie: jane.cookie },
      payload: { name: "  Hampter  ", timezone: "Europe/Amsterdam" },
    });

    expect(response.statusCode).toBe(204);
    expect(await me(jane)).toMatchObject({ name: "Hampter", timezone: "Europe/Amsterdam" });
  });

  it("rejects an unknown time zone", async () => {
    const response = await server.app.inject({
      method: "PATCH",
      url: "/api/account/profile",
      headers: { cookie: jane.cookie },
      payload: { name: "Jane Doe", timezone: "Mars/Olympus" },
    });

    expect(response.statusCode).toBe(400);
  });
});

describe("avatar", () => {
  it("stores an uploaded photo, serves it to signed-in people and removes it", async () => {
    expect((await upload(jane, png, "image/png")).statusCode).toBe(204);
    const image = (await me(jane)).image ?? "";
    expect(image).toMatch(/^\/api\/avatars\/[0-9a-f-]{36}\.png$/);

    const served = await server.app.inject({
      method: "GET",
      url: image,
      headers: { cookie: jane.cookie },
    });
    const anonymous = await server.app.inject({ method: "GET", url: image });
    expect(served.rawPayload.equals(png)).toBe(true);
    expect(anonymous.statusCode).toBe(401);

    await server.app.inject({
      method: "DELETE",
      url: "/api/account/avatar",
      headers: { cookie: jane.cookie },
    });
    expect((await me(jane)).image).toBeNull();
    const gone = await server.app.inject({
      method: "GET",
      url: image,
      headers: { cookie: jane.cookie },
    });
    expect(gone.statusCode).toBe(404);
  });

  it("refuses SVG and files that only claim to be images", async () => {
    expect((await upload(jane, svg, "image/svg+xml")).statusCode).toBe(415);
    expect((await upload(jane, Buffer.from("hello"), "image/png")).statusCode).toBe(415);
  });
});
