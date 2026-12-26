import {
  attachmentPath,
  type Folder,
  type Note,
  type NoteComment,
  type NoteMatch,
  type OpenNote,
  type Share,
  type SharedVault,
  type ShareLevel,
  type ShareTarget,
  type Team,
  type Vault,
} from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;
type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

const MINE = "/api/vault";

let server: Server;
let jane: TestUser;
let hampter: TestUser;
// Jane's vault as someone else reaches it.
let shared: string;

function call(actor: TestUser, method: Method, url: string, payload?: object) {
  return server.app.inject({ method, url, headers: { cookie: actor.cookie }, payload });
}

async function status(actor: TestUser, method: Method, url: string, payload?: object) {
  return (await call(actor, method, url, payload)).statusCode;
}

async function addNote(title: string, folderId?: string, content = "") {
  const made = await call(jane, "POST", `${MINE}/notes`, { title, folderId });
  const note = made.json<Note>();
  const url = `${MINE}/notes/${note.id}/content`;
  return (await call(jane, "PUT", url, { content, version: note.version })).json<Note>();
}

async function addFolder(name: string, parentId?: string) {
  return (await call(jane, "POST", `${MINE}/folders`, { name, parentId })).json<Folder>();
}

function share(target: ShareTarget, level: ShareLevel, person = hampter) {
  return call(jane, "POST", `${MINE}/shares`, { target, personIds: [person.id], level });
}

async function sharesOf(query = "") {
  return (await call(jane, "GET", `${MINE}/shares${query}`)).json<Share[]>();
}

async function seen(actor = hampter) {
  return (await call(actor, "GET", shared)).json<Vault>();
}

beforeEach(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "member");
  hampter = await addUser(server, "Hampter", "member");
  const { id } = (await call(jane, "GET", MINE)).json<Vault>();
  shared = `/api/vaults/${id}`;
});

afterEach(async () => {
  await server.app.close();
});

describe("a shared note", () => {
  it("shows itself and nothing else of the vault", async () => {
    const folder = await addFolder("Private");
    const food = await addNote("Food", folder.id, "Hay");
    const secret = await addNote("Secret", folder.id, "Read [[Food]] about hay");
    expect(await status(hampter, "GET", shared)).toBe(404);
    expect((await share({ noteId: food.id }, "viewer")).statusCode).toBe(204);

    const vault = await seen();
    expect(vault).toMatchObject({ full: false, level: null, folders: [] });
    expect(vault.notes).toEqual([
      { id: food.id, title: "Food", folderId: null, level: "viewer", tags: [] },
    ]);
    const opened = (await call(hampter, "GET", `${shared}/notes/${food.id}`)).json<OpenNote>();
    expect(opened).toMatchObject({ content: "Hay", folderId: null, backlinks: [] });
    const found = await call(hampter, "GET", `${shared}/search?q=hay`);
    expect(found.json<NoteMatch[]>().map(({ title }) => title)).toEqual(["Food"]);
    expect(await status(hampter, "GET", `${shared}/notes/${secret.id}`)).toBe(404);
    expect(await status(hampter, "PATCH", `${shared}/folders/${folder.id}`, { name: "x" })).toBe(
      404,
    );
  });

  it("can be changed by an editor, but not moved, copied or deleted", async () => {
    const folder = await addFolder("Private");
    const food = await addNote("Food");
    const url = `${shared}/notes/${food.id}`;
    const text = { content: "Seeds", version: food.version };
    await share({ noteId: food.id }, "viewer");
    expect(await status(hampter, "PUT", `${url}/content`, text)).toBe(403);
    expect(await status(hampter, "PATCH", url, { title: "Meals" })).toBe(403);

    await share({ noteId: food.id }, "editor");
    expect(await status(hampter, "PUT", `${url}/content`, text)).toBe(200);
    expect(await status(hampter, "PATCH", url, { title: "Meals" })).toBe(200);
    expect(await status(hampter, "PATCH", url, { folderId: folder.id })).toBe(403);
    expect(await status(hampter, "POST", `${url}/duplicate`)).toBe(403);
    expect(await status(hampter, "DELETE", url)).toBe(403);
    expect(await status(hampter, "POST", `${shared}/notes`, {})).toBe(403);
    expect(await status(hampter, "POST", `${shared}/folders`, { name: "Mine" })).toBe(403);
  });

  it("shows its files, not those of other notes", async () => {
    const upload = async (actor: TestUser, base: string) =>
      server.app.inject({
        method: "POST",
        url: `${base}/files?name=cage.png`,
        headers: { cookie: actor.cookie, "content-type": "application/octet-stream" },
        payload: Buffer.from("hampter"),
      });
    const mine = (await upload(jane, MINE)).json<{ id: string }>().id;
    const other = (await upload(jane, MINE)).json<{ id: string }>().id;
    const food = await addNote("Food", undefined, `![cage.png](${attachmentPath(mine)})`);
    await addNote("Secret", undefined, `![cage.png](${attachmentPath(other)})`);
    await share({ noteId: food.id }, "commenter");
    expect(await status(hampter, "GET", attachmentPath(mine))).toBe(200);
    expect(await status(hampter, "GET", attachmentPath(other))).toBe(404);
    expect((await upload(hampter, shared)).statusCode).toBe(404);
    await share({ noteId: food.id }, "editor");
    const added = await upload(hampter, shared);
    expect(await status(hampter, "GET", attachmentPath(added.json<{ id: string }>().id))).toBe(200);
  });
});

describe("a shared folder", () => {
  it("takes along everything in it, with the highest level that counts", async () => {
    const outer = await addFolder("Care");
    const inner = await addFolder("Food", outer.id);
    const top = await addNote("Top");
    const hay = await addNote("Hay", inner.id);
    await share({ folderId: inner.id }, "editor");
    await share({ noteId: hay.id }, "viewer");
    const vault = await seen();
    expect(vault.folders).toEqual([
      { id: inner.id, name: "Food", parentId: null, level: "editor" },
    ]);
    expect(vault.notes).toEqual([
      { id: hay.id, title: "Hay", folderId: inner.id, level: "editor", tags: [] },
    ]);

    const into = { folderId: inner.id };
    expect(await status(hampter, "POST", `${shared}/notes`, into)).toBe(201);
    expect(
      await status(hampter, "POST", `${shared}/folders`, { name: "A", parentId: inner.id }),
    ).toBe(201);
    const url = `${shared}/notes/${hay.id}`;
    expect(await status(hampter, "PATCH", url, { folderId: outer.id })).toBe(403);
    expect(await status(hampter, "PATCH", url, { folderId: null })).toBe(403);
    expect(await status(hampter, "PATCH", `${shared}/notes/${top.id}`, into)).toBe(404);
    expect(await status(hampter, "DELETE", `${shared}/folders/${inner.id}`)).toBe(403);
    expect(await status(hampter, "PATCH", `${shared}/folders/${inner.id}`, { name: "Eat" })).toBe(
      200,
    );
    expect(await status(hampter, "DELETE", url)).toBe(204);
  });
});

describe("sharing", () => {
  it("lists who has access and where from, and takes it away again", async () => {
    const folder = await addFolder("Care");
    const food = await addNote("Food", folder.id);
    const other = await addNote("Other");
    const john = await addUser(server, "John Doe", "member");
    await share({}, "viewer", john);
    await share({ folderId: folder.id }, "commenter");
    await share({ noteId: food.id }, "editor");
    await share({ noteId: other.id }, "editor");
    const list = await sharesOf(`?noteId=${food.id}`);
    expect(list.map(({ person, level, via }) => [person?.name, level, via])).toEqual(
      expect.arrayContaining([
        ["Hampter", "editor", null],
        ["Hampter", "commenter", "Care"],
        ["John Doe", "viewer", "the whole vault"],
      ]),
    );
    expect(list).toHaveLength(3);

    const [everyone] = await sharesOf();
    const url = `${MINE}/shares/${everyone?.id ?? ""}`;
    expect((await seen(john)).level).toBe("viewer");
    expect(await status(jane, "PATCH", url, { level: "editor" })).toBe(204);
    expect((await seen(john)).level).toBe("editor");
    expect(await status(jane, "DELETE", url)).toBe(204);
    expect(await status(john, "GET", shared)).toBe(404);
  });

  it("is only for who belongs to the vault", async () => {
    const food = await addNote("Food");
    await share({}, "editor");
    const [given] = await sharesOf();
    const john = await addUser(server, "John Doe", "member");
    const input = { target: { noteId: food.id }, personIds: [john.id], level: "viewer" };
    expect(await status(hampter, "POST", `${shared}/shares`, input)).toBe(404);
    expect(await status(hampter, "GET", `${shared}/shares`)).toBe(404);
    expect(await status(hampter, "DELETE", `${shared}/shares/${given?.id ?? ""}`)).toBe(404);
    // Nor from another vault, or with someone who can't have it.
    expect(await status(hampter, "DELETE", `${MINE}/shares/${given?.id ?? ""}`)).toBe(404);
    const guest = await addUser(server, "Guest", "guest");
    expect((await share({ noteId: food.id }, "viewer", guest)).statusCode).toBe(404);
    expect((await share({ noteId: food.id }, "viewer", jane)).statusCode).toBe(404);
    expect(await status(jane, "POST", `${MINE}/shares`, { target: {}, level: "viewer" })).toBe(400);
    const company = { target: {}, personIds: [john.id], level: "viewer" };
    expect(await status(jane, "POST", "/api/company/vault/shares", company)).toBe(404);
  });

  it("goes to a team for as long as someone is in it", async () => {
    const admin = await addUser(server, "John Doe", "admin");
    const { id } = (await call(admin, "POST", "/api/teams", { name: "Care" })).json<Team>();
    await call(admin, "PUT", `/api/teams/${id}/members`, { userIds: [hampter.id] });
    await addNote("Food");
    const input = { target: {}, teamIds: [id], level: "viewer" };
    expect(await status(jane, "POST", `${MINE}/shares`, input)).toBe(204);
    expect((await seen()).notes).toHaveLength(1);
    await call(admin, "PUT", `/api/teams/${id}/members`, { userIds: [] });
    expect(await status(hampter, "GET", shared)).toBe(404);
  });

  it("lists what others share with you", async () => {
    const mine = async (actor: TestUser) =>
      (await call(actor, "GET", "/api/shared-with-me")).json<SharedVault[]>();
    const folder = await addFolder("Care");
    await addNote("Hay", folder.id);
    const food = await addNote("Food");
    await share({ folderId: folder.id }, "viewer");
    await share({ noteId: food.id }, "viewer");
    const [vault] = await mine(hampter);
    expect(vault).toMatchObject({ whole: false, home: { kind: "own", name: "Jane Doe" } });
    expect(vault?.items.map(({ name }) => name)).toEqual(["Care", "Food"]);
    expect(await mine(jane)).toEqual([]);
    // Opening your own vault this way is fine.
    expect((await seen(jane)).full).toBe(true);
  });
});

describe("comments on a note", () => {
  it("are for commenters and up", async () => {
    const food = await addNote("Food");
    const mine = `${MINE}/notes/${food.id}/comments`;
    const theirs = `${shared}/notes/${food.id}/comments`;
    expect(await status(hampter, "GET", theirs)).toBe(404);
    const first = (await call(jane, "POST", mine, { text: "More hay" })).json<NoteComment>();
    await share({ noteId: food.id }, "viewer");
    expect((await call(hampter, "GET", theirs)).json<NoteComment[]>()).toMatchObject([
      { text: "More hay", canEdit: false, canDelete: false },
    ]);
    expect(await status(hampter, "POST", theirs, { text: "Yum" })).toBe(403);

    await share({ noteId: food.id }, "commenter");
    expect(await status(hampter, "POST", theirs, { text: " " })).toBe(400);
    const added = (await call(hampter, "POST", theirs, { text: "Yum" })).json<NoteComment>();
    const edited = await call(hampter, "PATCH", `${theirs}/${added.id}`, { text: "Yum!" });
    expect(edited.json<NoteComment>()).toMatchObject({ text: "Yum!", canEdit: true });
    expect(edited.json<NoteComment>().editedAt).not.toBeNull();
    expect(await status(hampter, "PATCH", `${theirs}/${first.id}`, { text: "No" })).toBe(403);
    expect(await status(hampter, "DELETE", `${theirs}/${first.id}`)).toBe(403);
    expect(await status(hampter, "DELETE", `${theirs}/nope`)).toBe(404);
    // Whose note it is can take a comment away, not change it.
    expect(await status(jane, "PATCH", `${mine}/${added.id}`, { text: "No" })).toBe(403);
    expect(await status(jane, "DELETE", `${mine}/${added.id}`)).toBe(204);
    expect((await call(jane, "GET", mine)).json<NoteComment[]>()).toHaveLength(1);
  });

  it("can be on its canvas, with replies, until they are resolved", async () => {
    const cage = await addNote("Cage");
    const mine = `${MINE}/notes/${cage.id}/comments`;
    const theirs = `${shared}/notes/${cage.id}/comments`;
    const add = async (body: object) => (await call(jane, "POST", mine, body)).json<NoteComment>();
    const spot = { x: 12.5, y: -3, item: { id: "wheel", x: 0, y: 10 } };
    const first = await add({ text: "Too small", spot });
    expect(first).toMatchObject({ spot, replyToId: null, resolved: false });
    const reply = await add({ text: "Agreed", replyToId: first.id });
    expect(reply).toMatchObject({ spot: null, replyToId: first.id });

    const under = await add({ text: "Under the text" });
    expect(await status(jane, "POST", mine, { text: "No", replyToId: under.id })).toBe(404);
    expect(await status(jane, "POST", mine, { text: "No", replyToId: reply.id })).toBe(404);
    expect(await status(jane, "POST", mine, { text: "No", replyToId: first.id, spot })).toBe(400);

    const resolved = { resolved: true };
    await share({ noteId: cage.id }, "viewer");
    expect(await status(hampter, "PATCH", `${theirs}/${first.id}`, resolved)).toBe(403);
    await share({ noteId: cage.id }, "commenter");
    expect(await status(hampter, "PATCH", `${theirs}/${under.id}`, resolved)).toBe(404);
    expect(await status(hampter, "PATCH", `${theirs}/${first.id}`, {})).toBe(400);
    const done = await call(hampter, "PATCH", `${theirs}/${first.id}`, resolved);
    expect(done.json<NoteComment>()).toMatchObject({ resolved: true, editedAt: null });
    const open = await call(hampter, "PATCH", `${theirs}/${first.id}`, { resolved: false });
    expect(open.json<NoteComment>()).toMatchObject({ resolved: false });
    const next = { x: 40, y: 2, item: null };
    const moved = await call(hampter, "PATCH", `${theirs}/${first.id}`, { spot: next });
    expect(moved.json<NoteComment>()).toMatchObject({ spot: next, text: "Too small" });
    expect(await status(hampter, "PATCH", `${theirs}/${under.id}`, { spot: next })).toBe(404);

    expect(await status(jane, "DELETE", `${mine}/${first.id}`)).toBe(204);
    const left = (await call(jane, "GET", mine)).json<NoteComment[]>();
    expect(left.map(({ text }) => text)).toEqual(["Under the text"]);
  });
});
