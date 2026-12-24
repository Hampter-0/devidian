import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { attachmentPath, type Note } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  notificationsFixture,
  type NotificationsFixture,
  type TestUser,
} from "../../testing/notifications-fixture.js";
import { addUser } from "../../testing/members-fixture.js";

const MINE = "/api/vault";
const PROJECT = "/api/projects/DEV/vault";
const HOUR = 60 * 60 * 1000;

let world: NotificationsFixture;

function send(name: string, base = MINE, actor = world.jane) {
  return world.app.inject({
    method: "POST",
    url: `${base}/files?name=${encodeURIComponent(name)}`,
    headers: { cookie: actor.cookie, "content-type": "application/octet-stream" },
    payload: Buffer.from("hampter"),
  });
}

async function upload(name: string, base = MINE) {
  return (await send(name, base)).json<{ id: string }>().id;
}

async function addNote(content: string) {
  const note = (await world.call(world.jane, "POST", `${MINE}/notes`, {})).json<Note>();
  await write(note, content);
  return note;
}

async function write({ id }: Note, content: string) {
  const { version } = (await world.call(world.jane, "GET", `${MINE}/notes/${id}`)).json<Note>();
  await world.call(world.jane, "PUT", `${MINE}/notes/${id}/content`, { content, version });
}

function open(id: string, actor: TestUser = world.jane) {
  return world.app.inject({ url: attachmentPath(id), headers: { cookie: actor.cookie } });
}

function filesOnDisk() {
  const folder = join(world.dataDir, "files");
  if (!existsSync(folder)) {
    return 0;
  }
  return readdirSync(folder).length;
}

async function cleanUpAfter(hours: number) {
  await world.services.vaultFiles.cleanUp(new Date(Date.now() + hours * HOUR));
}

beforeEach(async () => {
  world = await notificationsFixture();
});

afterEach(async () => {
  await world.app.close();
});

describe("files in a vault", () => {
  it("keeps the files of your own vault to yourself", async () => {
    const id = await upload("cage.png");
    const mine = await open(id);
    expect(mine.statusCode).toBe(200);
    expect(mine.body).toBe("hampter");
    expect(mine.headers["content-type"]).toBe("image/png");
    const stranger = await addUser(world, "Hampter", "owner");
    expect((await open(id, stranger)).statusCode).toBe(404);
  });

  it("shows the files of a project to who sees the project", async () => {
    const id = await upload("plan.pdf", PROJECT);
    const stranger = await addUser(world, "Hampter", "member");
    expect((await open(id)).statusCode).toBe(200);
    expect((await open(id, stranger)).statusCode).toBe(404);
    expect((await send("plan.pdf", PROJECT, stranger)).statusCode).toBe(404);
    const guest = await addUser(world, "Guest", "guest");
    expect((await send("plan.pdf", MINE, guest)).statusCode).toBe(403);
    expect(filesOnDisk()).toBe(1);
  });

  it("shows the files of a team to the team and the company's to everyone", async () => {
    const owner = await addUser(world, "Hampter", "owner");
    const made = await world.call(owner, "POST", "/api/teams", { name: "Care" });
    const { id: teamId } = made.json<{ id: string }>();
    const { jane } = world;
    await world.call(owner, "PUT", `/api/teams/${teamId}/members`, { userIds: [jane.id] });
    const rota = await upload("rota.pdf", `/api/teams/${teamId}/vault`);
    const rules = await upload("rules.pdf", "/api/company/vault");
    expect((await open(rota)).statusCode).toBe(200);
    expect((await open(rota, owner)).statusCode).toBe(404);
    expect((await open(rules, owner)).statusCode).toBe(200);
  });

  it("wants a name", async () => {
    expect((await send(" ")).statusCode).toBe(400);
  });

  it("keeps a file that a copy of the note still shows", async () => {
    const id = await upload("cage.png");
    const image = `![cage.png](${attachmentPath(id)})`;
    const note = await addNote(image);
    await world.call(world.jane, "POST", `${MINE}/notes/${note.id}/duplicate`);
    await cleanUpAfter(0);
    await world.call(world.jane, "DELETE", `${MINE}/notes/${note.id}`);
    await cleanUpAfter(100);
    expect((await open(id)).statusCode).toBe(200);
  });

  it("keeps a file that comes back in time", async () => {
    const id = await upload("cage.png");
    const image = `![cage.png](${attachmentPath(id)})`;
    const note = await addNote(image);
    await write(note, "");
    await cleanUpAfter(1);
    await write(note, image);
    await cleanUpAfter(50);
    await write(note, "");
    await cleanUpAfter(51);
    await cleanUpAfter(74);
    expect((await open(id)).statusCode).toBe(200);
    await cleanUpAfter(76);
    expect((await open(id)).statusCode).toBe(404);
  });
});
