import {
  attachmentPath,
  type Note,
  type NoteVersion,
  type OpenNote,
  type OpenNoteVersion,
  type Vault,
} from "@devidian/shared";
import { eq, note as notes, noteVersion } from "@devidian/db";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  notificationsFixture,
  type NotificationsFixture,
  type TestUser,
} from "../../testing/notifications-fixture.js";

const VAULT = "/api/projects/DEV/vault";
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

let world: NotificationsFixture;
let id: string;
let versionOfText: number;

beforeEach(async () => {
  world = await notificationsFixture();
  const made = await world.call(world.jane, "POST", `${VAULT}/notes`, { title: "Food" });
  id = made.json<Note>().id;
  versionOfText = 1;
});

afterEach(async () => {
  await world.app.close();
});

const url = (path = "") => `${VAULT}/notes/${id}${path}`;

async function write(content: string, actor: TestUser = world.jane) {
  const body = { content, version: versionOfText };
  const saved = await world.call(actor, "PUT", url("/content"), body);
  expect(saved.statusCode).toBe(200);
  versionOfText += 1;
}

const list = async (actor: TestUser = world.jane) =>
  (await world.call(actor, "GET", url("/versions"))).json<NoteVersion[]>();
const open = async (version: string) =>
  (await world.call(world.jane, "GET", url(`/versions/${version}`))).json<OpenNoteVersion>();

// As if everything until now was a while ago.
async function later(time: number) {
  const back = (at: Date) => new Date(at.getTime() - time);
  for (const row of await world.db.select().from(notes).where(eq(notes.id, id))) {
    const changes = { createdAt: back(row.createdAt), updatedAt: back(row.updatedAt) };
    await world.db.update(notes).set(changes).where(eq(notes.id, id));
  }
  for (const row of await world.db.select().from(noteVersion)) {
    const changes = { keptAt: back(row.keptAt), savedAt: back(row.savedAt) };
    await world.db.update(noteVersion).set(changes).where(eq(noteVersion.id, row.id));
  }
}

describe("the versions of a note", () => {
  it("are kept per stretch of writing and per person", async () => {
    await write("Hay");
    await write("Hay and water");
    expect(await list()).toEqual([]);
    await later(11 * MINUTE);
    await write("Hay, water and seeds");
    await write("Hay, water, seeds");
    await write("By John", world.john);
    const versions = await list();
    expect(versions.map(({ author }) => author?.name)).toEqual(["Jane Doe", "Jane Doe"]);
    const texts = await Promise.all(versions.map((version) => open(version.id)));
    expect(texts.map(({ content }) => content)).toEqual(["Hay, water, seeds", "Hay and water"]);
  });

  it("have the canvas too, and one can be put back and undone", async () => {
    const canvas = {
      nodes: [
        {
          id: "a",
          kind: "text",
          x: 0,
          y: 0,
          width: 100,
          height: 40,
          color: "gray",
          parentId: null,
          text: "Cage",
          textSize: "medium",
        },
      ],
      edges: [],
    };
    await write("Hay");
    await world.call(world.jane, "PUT", url("/canvas"), { canvas, version: 1 });
    await write("By John", world.john);
    const [version] = await list();
    const restored = await world.call(
      world.john,
      "POST",
      url(`/versions/${version?.id ?? ""}/restore`),
    );
    expect(restored.json<Note>()).toMatchObject({ content: "Hay", canvas, version: 4 });
    const [undo] = await list();
    expect((await open(undo?.id ?? "")).content).toBe("By John");
  });

  it("are only for who can change the note", async () => {
    await write("Secret");
    await write("Open", world.john);
    const vaultId = (await world.call(world.jane, "GET", VAULT)).json<Vault>().id;
    await world.call(world.jane, "PUT", "/api/projects/DEV/access", { memberIds: [world.jane.id] });
    await world.call(world.jane, "POST", `${VAULT}/shares`, {
      target: { noteId: id },
      personIds: [world.john.id],
      teamIds: [],
      level: "commenter",
    });
    const path = `/api/vaults/${vaultId}/notes/${id}/versions`;
    expect((await world.call(world.john, "GET", path)).statusCode).toBe(403);
    expect((await world.call(world.john, "GET", url("/versions"))).statusCode).toBe(404);
    expect((await world.call(world.jane, "GET", url("/versions/hampter"))).statusCode).toBe(404);
  });

  it("don't go along to another vault", async () => {
    await write("Secret");
    await write("Open", world.john);
    const vaultId = (await world.call(world.jane, "GET", "/api/vault")).json<Vault>().id;
    await world.call(world.jane, "POST", url("/transfer"), { vaultId, copy: false });
    const moved = await world.call(world.jane, "GET", `/api/vault/notes/${id}/versions`);
    expect(moved.json()).toEqual([]);
  });

  it("keep the files that show in them", async () => {
    const file = await world.app.inject({
      method: "POST",
      url: `${VAULT}/files?name=cage.txt`,
      headers: { cookie: world.jane.cookie, "content-type": "application/octet-stream" },
      payload: Buffer.from("hampter"),
    });
    const path = attachmentPath(file.json<{ id: string }>().id);
    await write(`![cage.txt](${path})`);
    await write("Gone", world.john);
    await world.services.vaultFiles.cleanUp(new Date(Date.now() + 2 * DAY));
    await world.services.vaultFiles.cleanUp(new Date(Date.now() + 4 * DAY));
    expect((await world.call(world.jane, "GET", path)).statusCode).toBe(200);
  });

  it("become one a day after a week, and go after a year", async () => {
    for (const day of [400, 20, 20, 20, 1, 1]) {
      const at = new Date(Date.UTC(2026, 11, 24, 12) - day * DAY);
      await world.db
        .insert(noteVersion)
        .values({ noteId: id, content: String(day), savedAt: at, keptAt: at });
    }
    await world.services.versions.cleanUp(new Date(Date.UTC(2026, 11, 24, 12)));
    const left = await world.db.select().from(noteVersion);
    expect(left.map(({ content }) => content).sort()).toEqual(["1", "1", "20"]);
  });

  it("don't change what a save does when someone else was first", async () => {
    await write("Hay");
    const late = await world.call(world.john, "PUT", url("/content"), { content: "x", version: 1 });
    expect(late.statusCode).toBe(409);
    const now = (await world.call(world.jane, "GET", url())).json<OpenNote>();
    expect(now.content).toBe("Hay");
    expect(await list()).toEqual([]);
  });
});
