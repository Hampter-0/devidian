import type { Folder, Note, Vault, VaultLinks } from "@devidian/shared";
import { afterEach, beforeEach, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;

const MINE = "/api/vault";

let server: Server;
let jane: TestUser;
let hampter: TestUser;

function call(actor: TestUser, method: "GET" | "POST" | "PUT", url: string, payload?: object) {
  return server.app.inject({ method, url, headers: { cookie: actor.cookie }, payload });
}

async function addNote(title: string, content: string, folderId?: string) {
  const note = (await call(jane, "POST", `${MINE}/notes`, { title, folderId })).json<Note>();
  const url = `${MINE}/notes/${note.id}/content`;
  await call(jane, "PUT", url, { content, version: note.version });
  return note;
}

const linksOf = async (base = MINE, who = jane) =>
  (await call(who, "GET", `${base}/links`)).json<VaultLinks>();

beforeEach(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "member");
  hampter = await addUser(server, "Hampter", "member");
});

afterEach(async () => {
  await server.app.close();
});

it("lists every link once, also to notes that aren't there", async () => {
  const plan = await addNote("Plan", "[[Food]] and [[food|hay]], a [[Wheel]], not `[[Code]]`");
  await addNote("Food", "Nothing");
  const links = await linksOf();
  expect(links).toHaveLength(2);
  expect(links.map(({ from }) => from)).toEqual([plan.id, plan.id]);
  expect(links.map(({ to }) => to.toLowerCase())).toEqual(["food", "wheel"]);
  expect(await linksOf(MINE, hampter)).toEqual([]);
});

it("leaves out links from notes that aren't shared", async () => {
  const folder = (await call(jane, "POST", `${MINE}/folders`, { name: "Cage" })).json<Folder>();
  const shared = await addNote("Shared", "[[Secret]]", folder.id);
  await addNote("Secret", "[[Shared]]");
  const share = { target: { folderId: folder.id }, personIds: [hampter.id], level: "viewer" };
  await call(jane, "POST", `${MINE}/shares`, share);
  const { id } = (await call(jane, "GET", MINE)).json<Vault>();
  expect(await linksOf(`/api/vaults/${id}`, hampter)).toEqual([{ from: shared.id, to: "Secret" }]);
});
