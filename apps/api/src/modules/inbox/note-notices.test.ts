import type { Folder, Note, NoteComment, Share, ShareTarget, Vault } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import {
  notificationsFixture,
  type NotificationsFixture,
  type TestUser,
} from "../../testing/notifications-fixture.js";

const MINE = "/api/vault";

let fixture: NotificationsFixture;
let jane: TestUser;
let john: TestUser;
// Jane's vault as John reaches it.
let shared: string;
let note: Note;

async function addNote(title: string, folderId?: string) {
  return (await fixture.call(jane, "POST", `${MINE}/notes`, { title, folderId })).json<Note>();
}

function share(target: ShareTarget, level = "commenter", readers: object = {}) {
  const body = { target, personIds: [john.id], level, ...readers };
  return fixture.call(jane, "POST", `${MINE}/shares`, body);
}

function write(actor: TestUser, base: string, content: string, version: number) {
  return fixture.call(actor, "PUT", `${base}/notes/${note.id}/content`, { content, version });
}

async function comment(actor: TestUser, base: string, text: string) {
  const url = `${base}/notes/${note.id}/comments`;
  return (await fixture.call(actor, "POST", url, { text })).json<NoteComment>();
}

async function told(actor: TestUser) {
  const items = await fixture.inbox(actor);
  return items.map(({ kind, vaultItem, text }) => [kind, vaultItem?.name, text]);
}

async function unread(actor: TestUser) {
  return (await fixture.call(actor, "GET", "/api/inbox/unread")).json<{ count: number }>().count;
}

beforeEach(async () => {
  fixture = await notificationsFixture();
  ({ jane, john } = fixture);
  const { id } = (await fixture.call(jane, "GET", MINE)).json<Vault>();
  shared = `/api/vaults/${id}`;
  note = await addNote("Cage plans");
});

afterEach(async () => {
  await fixture.app.close();
});

describe("sharing", () => {
  it("tells who couldn't open it before, once", async () => {
    await share({ noteId: note.id });
    await share({ noteId: note.id }, "editor");
    expect(await told(john)).toEqual([["shared", "Cage plans", "note"]]);
    expect(await told(jane)).toEqual([]);
    expect(await unread(john)).toBe(1);
  });

  it("names a folder and a vault, and says nothing about what they had already", async () => {
    const folder = (
      await fixture.call(jane, "POST", `${MINE}/folders`, { name: "Wheels" })
    ).json<Folder>();
    const inside = await addNote("Quiet wheel", folder.id);
    await share({ folderId: folder.id });
    await share({ noteId: inside.id });
    await share({});
    expect(await told(john)).toEqual([
      ["shared", "The vault of Jane Doe", "vault"],
      ["shared", "Wheels", "folder"],
    ]);
  });

  it("reaches a team, but not its guests", async () => {
    const guest = await addUser(fixture, "Hampter", "guest");
    const team = await fixture.call(jane, "POST", "/api/teams", { name: "Care" });
    const { id } = team.json<{ id: string }>();
    const userIds = [jane.id, john.id, guest.id];
    await fixture.call(jane, "PUT", `/api/teams/${id}/members`, { userIds });
    await share({ noteId: note.id }, "viewer", { personIds: [], teamIds: [id] });
    expect(await told(john)).toEqual([["shared", "Cage plans", "note"]]);
    expect(await told(jane)).toEqual([]);
    expect(await told(guest)).toEqual([]);
  });

  it("hides what happened once it isn't shared anymore", async () => {
    await share({ noteId: note.id });
    const url = `${MINE}/shares`;
    const list = await fixture.call(jane, "GET", `${url}?noteId=${note.id}`);
    await fixture.call(jane, "DELETE", `${url}/${list.json<Share[]>()[0]?.id ?? ""}`);
    expect(await told(john)).toEqual([]);
    expect(await unread(john)).toBe(0);
    await fixture.sendMail();
    expect(fixture.emails).toEqual([]);
  });
});

describe("comments on a note", () => {
  beforeEach(async () => {
    await share({ noteId: note.id });
    const ids = (await fixture.inbox(john)).map(({ id }) => id);
    await fixture.call(john, "PATCH", "/api/inbox", { ids, archived: true });
  });

  it("reach whose vault it is and who commented, but not who wrote it", async () => {
    await comment(jane, MINE, "First");
    expect(await told(john)).toEqual([]);
    await comment(john, shared, "Second");
    await comment(jane, MINE, "Third");
    expect(await told(jane)).toEqual([["commented", "Cage plans", "Second"]]);
    expect(await told(john)).toEqual([["commented", "Cage plans", "Third"]]);
  });

  it("tell someone they are mentioned, once and only when they can open it", async () => {
    const hampter = await addUser(fixture, "Hampter", "member");
    const { id } = await comment(jane, MINE, "Hi @John Doe and @Hampter");
    const url = `${MINE}/notes/${note.id}/comments/${id}`;
    await fixture.call(jane, "PATCH", url, { text: "Hello @John Doe and @Hampter" });
    expect(await told(john)).toEqual([["mentioned", "Cage plans", "Hello @John Doe and @Hampter"]]);
    expect(await told(hampter)).toEqual([]);
  });

  it("tell who is added to one later", async () => {
    const { id } = await comment(jane, MINE, "Hi");
    const url = `${MINE}/notes/${note.id}/comments/${id}`;
    await fixture.call(jane, "PATCH", url, { text: "Hi @John Doe" });
    expect(await told(john)).toEqual([["mentioned", "Cage plans", "Hi @John Doe"]]);
  });

  it("take their notification along when they are deleted", async () => {
    const { id } = await comment(john, shared, "Oops");
    await fixture.call(john, "DELETE", `${shared}/notes/${note.id}/comments/${id}`);
    expect(await told(jane)).toEqual([]);
  });
});

it("tells about a mention in the note once, however often it is saved", async () => {
  await share({ noteId: note.id }, "editor");
  await write(jane, MINE, "Ask @John Doe", note.version);
  await write(jane, MINE, "Ask @John Doe about it", note.version + 1);
  await write(john, shared, "Ask @John Doe about it, or @Jane Doe", note.version + 2);
  expect((await told(john)).map(([kind]) => kind)).toEqual(["mentioned", "shared"]);
  expect(await told(jane)).toEqual([["mentioned", "Cage plans", ""]]);
});

it("mails a share at once with a link, and stops on request", async () => {
  await share({ noteId: note.id });
  await fixture.sendMail();
  expect(fixture.emails).toHaveLength(1);
  expect(fixture.emails[0]).toMatchObject({
    to: john.email,
    subject: "Cage plans · Jane Doe shared this note with you",
  });
  const path = shared.replace("/api/vaults", "/vault/shared");
  expect(fixture.emails[0]?.text).toContain(`${path}?note=${note.id}`);
  expect(fixture.emails[0]?.text).toContain("Stop emails about what is shared with you");

  const { id } = await comment(jane, MINE, "Look, @John Doe");
  await fixture.sendMail();
  expect(fixture.emails[1]?.text).toContain(`?note=${note.id}#comment-${id}`);

  await fixture.settings(john, { channels: { shared: { app: true, email: false } } });
  await fixture.call(jane, "DELETE", `${MINE}/notes/${note.id}`);
  note = await addNote("Food");
  await share({ noteId: note.id });
  await fixture.sendMail();
  expect(fixture.emails).toHaveLength(2);
  expect(await told(john)).toEqual([["shared", "Food", "note"]]);
});
