import type { Folder, Note, NoteMatch, NoteProperty, OpenNote, Vault } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;
type Method = "GET" | "POST" | "PUT" | "PATCH";

const MINE = "/api/vault";

let server: Server;
let jane: TestUser;
let hampter: TestUser;

function call(actor: TestUser, method: Method, url: string, payload?: object) {
  return server.app.inject({ method, url, headers: { cookie: actor.cookie }, payload });
}

async function addNote(title: string, content = "", folderId?: string) {
  const note = (await call(jane, "POST", `${MINE}/notes`, { title, folderId })).json<Note>();
  const url = `${MINE}/notes/${note.id}/content`;
  return (await call(jane, "PUT", url, { content, version: note.version })).json<Note>();
}

const tags = (...value: string[]): NoteProperty => ({ type: "tags", name: "tags", value });
const size: NoteProperty = { type: "number", name: "Size", value: 12 };

function save(note: Note, properties: unknown[], before: unknown[] = [], base = MINE, who = jane) {
  return call(who, "PUT", `${base}/notes/${note.id}/properties`, { properties, before });
}

async function open(note: Note) {
  return (await call(jane, "GET", `${MINE}/notes/${note.id}`)).json<OpenNote>();
}

async function vault(base = MINE, who = jane) {
  return (await call(who, "GET", base)).json<Vault>();
}

const tagsByTitle = ({ notes }: Vault) =>
  Object.fromEntries(notes.map((note) => [note.title, note.tags]));

beforeEach(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "member");
  hampter = await addUser(server, "Hampter", "member");
});

afterEach(async () => {
  await server.app.close();
});

describe("properties of a note", () => {
  it("are kept, copied and found", async () => {
    const note = await addNote("Cage");
    const colour: NoteProperty = { type: "list", name: "Colours", value: ["Purple"] };
    expect((await save(note, [size, colour])).json<Note>().properties).toEqual([size, colour]);
    expect((await open(note)).properties).toEqual([size, colour]);
    const copy = await call(jane, "POST", `${MINE}/notes/${note.id}/duplicate`);
    expect(copy.json<Note>().properties).toEqual([size, colour]);
    const found = await call(jane, "GET", `${MINE}/search?q=purple`);
    expect(found.json<NoteMatch[]>()).toHaveLength(2);
    expect((await vault()).properties).toEqual([
      { name: "Colours", type: "list" },
      { name: "Size", type: "number" },
    ]);
  });

  it("don't overwrite what someone else changed, or the text", async () => {
    const note = await addNote("Cage", "Text");
    await save(note, [size]);
    expect((await save(note, [tags("hay")])).statusCode).toBe(409);
    expect((await save(note, [size, tags("hay")], [size])).statusCode).toBe(200);
    expect(await open(note)).toMatchObject({ content: "Text", version: note.version });
  });

  it("are checked", async () => {
    const note = await addNote("Cage");
    expect((await save(note, [{ ...size, value: "big" }])).statusCode).toBe(400);
    expect((await save(note, [size, size])).statusCode).toBe(400);
  });
});

describe("tags", () => {
  it("come from the text and the properties", async () => {
    await save(await addNote("Cage", "# Big\n\n#wheel and #food/hay"), [tags("Wheel", "home")]);
    await addNote("Empty", "# Only a heading, see #12");
    expect(tagsByTitle(await vault())).toEqual({ Cage: ["Wheel", "home", "food/hay"], Empty: [] });
  });

  it("get a new name everywhere", async () => {
    const cage = await addNote("Cage", "#food/hay `#food`");
    await save(cage, [tags("food", "eat")]);
    const other = await addNote("Other", "#foodie");
    const renamed = await call(jane, "PATCH", `${MINE}/tags`, { from: "food", to: "eat" });
    expect(renamed.statusCode).toBe(204);
    expect(await open(cage)).toMatchObject({
      content: "#eat/hay `#food`",
      properties: [tags("eat")],
      version: cage.version + 1,
    });
    expect((await open(other)).version).toBe(other.version);
  });
});

it("shows and changes only what is shared", async () => {
  const folder = (await call(jane, "POST", `${MINE}/folders`, { name: "Cages" })).json<Folder>();
  const cage = await addNote("Cage", "#wheel", folder.id);
  const secret = await addNote("Secret", "#hidden");
  await save(secret, [size]);
  const { id } = await vault();
  const shared = `/api/vaults/${id}`;
  const share = { target: { folderId: folder.id }, personIds: [hampter.id] };
  await call(jane, "POST", `${MINE}/shares`, { ...share, level: "viewer" });
  const seen = await vault(shared, hampter);
  expect(tagsByTitle(seen)).toEqual({ Cage: ["wheel"] });
  expect(seen.properties).toEqual([]);
  expect((await save(cage, [size], [], shared, hampter)).statusCode).toBe(403);
  await call(jane, "POST", `${MINE}/shares`, { ...share, level: "editor" });
  expect((await save(cage, [size], [], shared, hampter)).statusCode).toBe(200);
  expect((await save(secret, [], [size], shared, hampter)).statusCode).toBe(404);
  const rename = await call(hampter, "PATCH", `${shared}/tags`, { from: "wheel", to: "x" });
  expect(rename.statusCode).toBe(403);
});
