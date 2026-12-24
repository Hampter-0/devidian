import type { Folder, Note, NoteProperty, Vault } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;
type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

const MINE = "/api/vault";
const NOTHING = { templatesFolderId: null, dailyFolderId: null, dailyTemplateId: null };
const moment = { day: "2026-12-24", time: "09:30" };

let server: Server;
let jane: TestUser;
let hampter: TestUser;

function call(actor: TestUser, method: Method, url: string, payload?: object) {
  return server.app.inject({ method, url, headers: { cookie: actor.cookie }, payload });
}

async function addFolder(name: string) {
  return (await call(jane, "POST", `${MINE}/folders`, { name })).json<Folder>();
}

async function addTemplate(content: string, properties: NoteProperty[] = [], folderId?: string) {
  const note = (
    await call(jane, "POST", `${MINE}/notes`, { title: "Template", folderId })
  ).json<Note>();
  const url = `${MINE}/notes/${note.id}`;
  await call(jane, "PUT", `${url}/content`, { content, version: note.version });
  await call(jane, "PUT", `${url}/properties`, { properties, before: [] });
  return note;
}

const configure = (settings: object, base = MINE, who = jane) =>
  call(who, "PUT", `${base}/settings`, { ...NOTHING, ...settings });
const settingsOf = async (base = MINE, who = jane) =>
  (await call(who, "GET", base)).json<Vault>().settings;

beforeEach(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "member");
  hampter = await addUser(server, "Hampter", "member");
});

afterEach(async () => {
  await server.app.close();
});

describe("a note from a template", () => {
  it("starts with its filled in text and properties", async () => {
    const made: NoteProperty = { type: "text", name: "Made", value: "{{date}}" };
    const { id } = await addTemplate("# {{title}} at {{time}}", [made]);
    const input = { title: "Cage", template: { id, ...moment } };
    const response = await call(jane, "POST", `${MINE}/notes`, input);
    expect(response.statusCode).toBe(201);
    expect(response.json<Note>()).toMatchObject({
      title: "Cage",
      content: "# Cage at 09:30",
      properties: [{ ...made, value: "2026-12-24" }],
    });
  });

  it("needs a template in the same vault", async () => {
    const { id } = await addTemplate("Secret");
    const input = { title: "Cage", template: { id, ...moment } };
    expect((await call(hampter, "POST", `${MINE}/notes`, input)).statusCode).toBe(404);
  });
});

describe("a daily note", () => {
  it("is made once, where and how the vault says", async () => {
    const folder = await addFolder("Days");
    const template = await addTemplate("{{date:dddd}}");
    const chosen = { dailyFolderId: folder.id, dailyTemplateId: template.id };
    expect((await configure(chosen)).statusCode).toBe(204);
    expect(await settingsOf()).toEqual({ ...NOTHING, ...chosen });
    const [first, second] = await Promise.all([
      call(jane, "POST", `${MINE}/daily`, moment),
      call(jane, "POST", `${MINE}/daily`, { ...moment, time: "10:00" }),
    ]);
    expect(first.json<Note>()).toMatchObject({
      title: "2026-12-24",
      content: "Thursday",
      folderId: folder.id,
    });
    expect(second.json<Note>().id).toBe(first.json<Note>().id);
  });

  it("goes to the top when its folder and template are gone", async () => {
    const folder = await addFolder("Days");
    const template = await addTemplate("Text", [], folder.id);
    await configure({ dailyFolderId: folder.id, dailyTemplateId: template.id });
    await call(jane, "DELETE", `${MINE}/folders/${folder.id}`);
    expect(await settingsOf()).toEqual(NOTHING);
    const note = (await call(jane, "POST", `${MINE}/daily`, moment)).json<Note>();
    expect(note).toMatchObject({ folderId: null, content: "" });
  });

  it("needs a real day", async () => {
    const wrong = { ...moment, day: "2026-02-30" };
    expect((await call(jane, "POST", `${MINE}/daily`, wrong)).statusCode).toBe(400);
  });
});

it("keeps settings to the vault and who belongs to it", async () => {
  const folder = await addFolder("Days");
  const theirs = await configure({ dailyFolderId: folder.id }, MINE, hampter);
  expect(theirs.statusCode).toBe(400);
  const { id } = (await call(jane, "GET", MINE)).json<Vault>();
  const share = { target: { folderId: folder.id }, personIds: [hampter.id], level: "editor" };
  await call(jane, "POST", `${MINE}/shares`, share);
  const shared = `/api/vaults/${id}`;
  expect(await settingsOf(shared, hampter)).toBeNull();
  expect((await configure({}, shared, hampter)).statusCode).toBe(403);
  expect((await call(hampter, "POST", `${shared}/daily`, moment)).statusCode).toBe(403);
});
