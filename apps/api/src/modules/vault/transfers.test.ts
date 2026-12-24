import {
  attachmentPath,
  type Folder,
  type InboxPage,
  type Note,
  type NoteComment,
  type OpenNote,
  type Transferred,
  type Vault,
} from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import {
  notificationsFixture,
  type NotificationsFixture,
  type TestUser,
} from "../../testing/notifications-fixture.js";

const MINE = "/api/vault";
const PROJECT = "/api/projects/DEV/vault";

let world: NotificationsFixture;

beforeEach(async () => {
  world = await notificationsFixture();
});

afterEach(async () => {
  await world.app.close();
});

const read = async <T>(url: string, actor: TestUser = world.jane) =>
  (await world.call(actor, "GET", url)).json<T>();
const vaultId = async (base: string, actor?: TestUser) => (await read<Vault>(base, actor)).id;
const titles = async (base: string) =>
  (await read<Vault>(base)).notes.map(({ title }) => title).sort();

async function addNote(title: string, content = "", folderId: string | null = null, base = MINE) {
  const made = await world.call(world.jane, "POST", `${base}/notes`, { title, folderId });
  const { id } = made.json<Note>();
  await world.call(world.jane, "PUT", `${base}/notes/${id}/content`, { content, version: 1 });
  return id;
}

async function addFolder(name: string, parentId: string | null = null, base = MINE) {
  const made = await world.call(world.jane, "POST", `${base}/folders`, { name, parentId });
  return made.json<Folder>().id;
}

function transfer(url: string, input: object, actor: TestUser = world.jane) {
  return world.call(actor, "POST", `${url}/transfer`, { copy: false, ...input });
}

async function upload(name: string) {
  const made = await world.app.inject({
    method: "POST",
    url: `${MINE}/files?name=${name}`,
    headers: { cookie: world.jane.cookie, "content-type": "application/octet-stream" },
    payload: Buffer.from("hampter"),
  });
  return made.json<{ id: string }>().id;
}

const show = (id: string) => `![cage.txt](${attachmentPath(id)})`;

async function openFile(content: string, actor: TestUser) {
  const [url = ""] = /\/api\/attachments\/[^)]+/.exec(content) ?? [];
  return (await world.app.inject({ url, headers: { cookie: actor.cookie } })).statusCode;
}

describe("taking a note to another vault", () => {
  it("moves it with its files and comments", async () => {
    const file = await upload("cage.txt");
    const id = await addNote("Food", show(file));
    const stays = await addNote("Other", show(file));
    await world.call(world.jane, "POST", `${MINE}/notes/${id}/comments`, { text: "Yum" });
    const to = await vaultId(PROJECT);
    const folderId = await addFolder("Care", null, PROJECT);

    const moved = await transfer(`${MINE}/notes/${id}`, { vaultId: to, folderId });
    expect(moved.json<Transferred>()).toEqual({ vaultId: to, id });
    expect(await titles(MINE)).toEqual(["Other"]);

    const note = await read<OpenNote>(`${PROJECT}/notes/${id}`, world.john);
    expect(note).toMatchObject({ title: "Food", folderId });
    expect(note.content).not.toContain(file);
    const comments = await read<NoteComment[]>(`${PROJECT}/notes/${id}/comments`, world.john);
    expect(comments).toMatchObject([{ text: "Yum" }]);

    await world.services.vaultFiles.cleanUp(new Date(Date.now() + 48 * 60 * 60 * 1000));
    await world.services.vaultFiles.cleanUp(new Date(Date.now() + 96 * 60 * 60 * 1000));
    expect(await openFile(note.content, world.john)).toBe(200);
    const other = await read<OpenNote>(`${MINE}/notes/${stays}`);
    expect(await openFile(other.content, world.jane)).toBe(200);
    expect(await openFile(other.content, world.john)).toBe(404);
  });

  it("copies it with its properties and leaves the first one", async () => {
    const id = await addNote("Food", "Hay");
    const properties = [{ type: "text", name: "Kind", value: "Fresh" }];
    const body = { properties, before: [] };
    await world.call(world.jane, "PUT", `${MINE}/notes/${id}/properties`, body);
    const to = await vaultId(PROJECT);
    const made = await transfer(`${MINE}/notes/${id}`, { vaultId: to, copy: true });
    const copy = made.json<Transferred>();
    expect(copy.id).not.toBe(id);
    expect(await titles(MINE)).toEqual(["Food"]);
    const note = await read<OpenNote>(`${PROJECT}/notes/${copy.id}`);
    expect(note).toMatchObject({ title: "Food", content: "Hay", folderId: null, properties });
  });

  it("gives it a number when the name is taken there", async () => {
    await addNote("Food", "", null, PROJECT);
    const id = await addNote("food", "See [[Food#Hay]]");
    await transfer(`${MINE}/notes/${id}`, { vaultId: await vaultId(PROJECT) });
    expect(await titles(PROJECT)).toEqual(["Food", "food 2"]);
    const { content } = await read<OpenNote>(`${PROJECT}/notes/${id}`);
    expect(content).toBe("See [[food 2#Hay]]");
  });

  it("ends who it was shared with, and keeps its place in the inbox for who sees it", async () => {
    const hampter = await addUser(world, "Hampter", "member");
    const id = await addNote("Food");
    await world.call(world.jane, "POST", `${MINE}/shares`, {
      target: { noteId: id },
      personIds: [hampter.id, world.john.id],
      teamIds: [],
      level: "editor",
    });
    const mine = await vaultId(MINE);
    await transfer(`${MINE}/notes/${id}`, { vaultId: await vaultId(PROJECT) });
    expect((await world.call(hampter, "GET", `/api/vaults/${mine}`)).statusCode).toBe(404);
    expect((await read<InboxPage>("/api/inbox", hampter)).items).toEqual([]);
    expect((await read<InboxPage>("/api/inbox", world.john)).items).toHaveLength(1);
  });
});

describe("taking a folder to another vault", () => {
  async function fill() {
    const care = await addFolder("Care");
    const daily = await addFolder("Daily", care);
    const food = await addNote("Food", "See [[Water]]", care);
    const water = await addNote("Water", "See [[Food]]", daily);
    await addNote("Outside", "See [[Food]]");
    await addNote("Food", "", null, PROJECT);
    return { care, daily, food, water };
  }

  it("moves everything in it and follows the links inside", async () => {
    const { care, daily, food, water } = await fill();
    const settings = { templatesFolderId: daily, dailyFolderId: care, dailyTemplateId: food };
    await world.call(world.jane, "PUT", `${MINE}/settings`, settings);
    await transfer(`${MINE}/folders/${care}`, { vaultId: await vaultId(PROJECT) });

    const left = await read<Vault>(MINE);
    expect(left.folders).toEqual([]);
    expect(left.notes.map(({ title }) => title)).toEqual(["Outside"]);
    expect(left.settings).toEqual({
      templatesFolderId: null,
      dailyFolderId: null,
      dailyTemplateId: null,
    });
    const there = await read<Vault>(PROJECT);
    expect(there.folders.find(({ id }) => id === daily)?.parentId).toBe(care);
    expect(there.notes.find(({ id }) => id === food)).toMatchObject({
      title: "Food 2",
      folderId: care,
    });
    const note = await read<OpenNote>(`${PROJECT}/notes/${water}`);
    expect(note.content).toBe("See [[Food 2]]");
    expect(note.backlinks.map(({ id }) => id)).toEqual([food]);
  });

  it("copies everything in it", async () => {
    const { care } = await fill();
    const top = await addFolder("Notes", null, PROJECT);
    const input = { vaultId: await vaultId(PROJECT), folderId: top, copy: true };
    const made = (await transfer(`${MINE}/folders/${care}`, input)).json<Transferred>();
    expect((await read<Vault>(MINE)).folders).toHaveLength(2);
    const { folders, notes } = await read<Vault>(PROJECT);
    expect(folders.find(({ id }) => id === made.id)).toMatchObject({ name: "Care", parentId: top });
    const daily = folders.find(({ name }) => name === "Daily");
    expect(daily?.parentId).toBe(made.id);
    expect(notes.find(({ title }) => title === "Water")?.folderId).toBe(daily?.id);
  });
});

describe("who may take something along", () => {
  it("lets a reader copy but not move, and only to where they can write", async () => {
    const id = await addNote("Food");
    const share = { target: { noteId: id }, teamIds: [], level: "viewer" };
    await world.call(world.jane, "POST", `${MINE}/shares`, {
      ...share,
      personIds: [world.john.id],
    });
    const mine = await vaultId(MINE);
    const johns = await vaultId(MINE, world.john);
    const from = `/api/vaults/${mine}/notes/${id}`;
    const { john } = world;
    expect((await transfer(from, { vaultId: johns }, john)).statusCode).toBe(403);
    expect((await transfer(from, { vaultId: johns, copy: true }, john)).statusCode).toBe(200);

    const own = await world.call(john, "POST", `${MINE}/notes`, { title: "Hay" });
    const hay = `${MINE}/notes/${own.json<Note>().id}`;
    expect((await transfer(hay, { vaultId: mine }, john)).statusCode).toBe(403);
  });

  it("refuses the same vault, a folder of another one and a vault you can't see", async () => {
    const id = await addNote("Food");
    const folderId = await addFolder("Care");
    const url = `${MINE}/notes/${id}`;
    const to = await vaultId(PROJECT);
    const johns = await vaultId(MINE, world.john);
    expect((await transfer(url, { vaultId: await vaultId(MINE) })).statusCode).toBe(400);
    expect((await transfer(url, { vaultId: to, folderId })).statusCode).toBe(400);
    expect((await transfer(url, { vaultId: johns })).statusCode).toBe(404);
    expect((await transfer(url, { vaultId: "hampter" })).statusCode).toBe(400);
  });
});
