import type { Folder, Note, NoteMatch, OpenNote, Team, Vault } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type TestUser = Awaited<ReturnType<typeof addUser>>;
type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

const MINE = "/api/vault";
const PROJECT = "/api/projects/DEV/vault";

let server: Server;
let jane: TestUser;
let hampter: TestUser;

function call(actor: TestUser, method: Method, url: string, payload?: object) {
  return server.app.inject({ method, url, headers: { cookie: actor.cookie }, payload });
}

async function addNote(title?: string, folderId?: string, base = MINE) {
  return (await call(jane, "POST", `${base}/notes`, { title, folderId })).json<Note>();
}

async function addFolder(name: string, parentId?: string) {
  return (await call(jane, "POST", `${MINE}/folders`, { name, parentId })).json<Folder>();
}

function write(note: Note, content: string, version = note.version) {
  return call(jane, "PUT", `${MINE}/notes/${note.id}/content`, { content, version });
}

async function open(note: Note) {
  return (await call(jane, "GET", `${MINE}/notes/${note.id}`)).json<OpenNote>();
}

beforeEach(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "member");
  hampter = await addUser(server, "Hampter", "member");
  await call(jane, "POST", "/api/projects", { name: "Devidian", key: "DEV", color: "#7c5cff" });
});

afterEach(async () => {
  await server.app.close();
});

describe("notes", () => {
  it("numbers new notes and keeps titles apart", async () => {
    expect((await addNote()).title).toBe("Untitled");
    const second = await addNote();
    expect(second.title).toBe("Untitled 2");
    const taken = await call(jane, "POST", `${MINE}/notes`, { title: "untitled" });
    expect(taken.statusCode).toBe(409);
    const url = `${MINE}/notes/${second.id}`;
    expect((await call(jane, "PATCH", url, { title: "UNTITLED" })).statusCode).toBe(409);
    expect((await call(jane, "PATCH", url, { title: "untitled 2" })).statusCode).toBe(200);
    expect((await call(jane, "PATCH", url, { title: "a [[b]]" })).statusCode).toBe(400);
  });

  it("doesn't overwrite what someone else saved", async () => {
    const note = await addNote("Food");
    const saved = (await write(note, "Hay")).json<Note>();
    expect(saved).toMatchObject({ content: "Hay", version: 2, updatedBy: { name: "Jane Doe" } });
    expect((await write(note, "Seeds")).statusCode).toBe(409);
    expect((await open(note)).content).toBe("Hay");
  });

  it("knows which notes link to it, and renames the links", async () => {
    const food = await addNote("Food");
    const plan = await addNote("Plan");
    await write(plan, "# Today\n\nBuy **more** [[food|hay]], see [[Food#Hay]] and `[[Food]]`");
    const { backlinks } = await open(food);
    expect(backlinks).toEqual([
      {
        id: plan.id,
        title: "Plan",
        excerpt: "Today Buy more [[food|hay]], see [[Food#Hay]] and [[Food]]",
      },
    ]);
    await call(jane, "PATCH", `${MINE}/notes/${food.id}`, { title: "Snacks" });
    const after = await open(plan);
    expect(after.content).toContain("[[Snacks|hay]], see [[Snacks#Hay]] and `[[Food]]`");
    expect(after.version).toBe(3);
    expect((await open(food)).backlinks).toHaveLength(1);
  });

  it("finds notes by their title and text", async () => {
    await addNote("Hay");
    const plan = await addNote("Plan");
    await addNote("Wheel");
    await write(plan, "Order 100% fresh hay");
    const search = async (words: string) =>
      (await call(jane, "GET", `${MINE}/search?q=${encodeURIComponent(words)}`)).json<
        NoteMatch[]
      >();
    expect((await search("hay")).map(({ title }) => title)).toEqual(["Hay", "Plan"]);
    expect(await search("0%")).toMatchObject([{ excerpt: "Order 100% fresh hay" }]);
    expect(await search("_")).toEqual([]);
  });

  it("copies and deletes a note", async () => {
    const note = await addNote("Food");
    await write(note, "Hay");
    const copy = await call(jane, "POST", `${MINE}/notes/${note.id}/duplicate`);
    expect(copy.json<Note>()).toMatchObject({ title: "Food copy", content: "Hay" });
    expect((await call(jane, "DELETE", `${MINE}/notes/${note.id}`)).statusCode).toBe(204);
    expect((await call(jane, "GET", `${MINE}/notes/${note.id}`)).statusCode).toBe(404);
  });
});

describe("folders", () => {
  it("hold notes and folders, but never themselves", async () => {
    const outer = await addFolder("Cage");
    const inner = await addFolder("Wheel", outer.id);
    const note = await addNote("Oil", inner.id);
    expect(note.folderId).toBe(inner.id);
    const url = `${MINE}/folders/${outer.id}`;
    expect((await call(jane, "PATCH", url, { parentId: inner.id })).statusCode).toBe(400);
    expect((await call(jane, "PATCH", url, { parentId: outer.id })).statusCode).toBe(400);
    expect((await call(jane, "PATCH", url, { name: "Home" })).json<Folder>().name).toBe("Home");
    expect((await call(jane, "DELETE", url)).statusCode).toBe(204);
    expect((await call(jane, "GET", MINE)).json<Vault>()).toMatchObject({ folders: [], notes: [] });
  });
});

describe("who sees a vault", () => {
  it("keeps your own vault to you", async () => {
    const note = await addNote("Secret");
    const url = `${MINE}/notes/${note.id}`;
    expect((await call(hampter, "GET", MINE)).json<Vault>().notes).toEqual([]);
    expect((await call(hampter, "GET", url)).statusCode).toBe(404);
    expect((await call(hampter, "PATCH", url, { title: "Mine" })).statusCode).toBe(404);
    expect((await call(hampter, "DELETE", url)).statusCode).toBe(404);
    // Nor can it be reached through a project.
    expect((await call(jane, "GET", `${PROJECT}/notes/${note.id}`)).statusCode).toBe(404);
  });

  it("shares a project's vault with its members", async () => {
    const note = await addNote("Decisions", undefined, PROJECT);
    expect((await call(hampter, "GET", PROJECT)).statusCode).toBe(404);
    await call(jane, "PUT", "/api/projects/DEV/access", {
      memberIds: [jane.id, hampter.id],
      teamIds: [],
    });
    const seen = await call(hampter, "GET", `${PROJECT}/notes/${note.id}`);
    expect(seen.json<OpenNote>().title).toBe("Decisions");
  });

  it("shares a team's vault with the people in it, also not with an admin", async () => {
    const admin = await addUser(server, "John Doe", "admin");
    const { id } = (await call(admin, "POST", "/api/teams", { name: "Care" })).json<Team>();
    const base = `/api/teams/${id}/vault`;
    await call(admin, "PUT", `/api/teams/${id}/members`, { userIds: [jane.id] });
    const note = await addNote("Rota", undefined, base);
    expect(note.title).toBe("Rota");
    for (const outsider of [hampter, admin]) {
      expect((await call(outsider, "GET", base)).statusCode).toBe(404);
      expect((await call(outsider, "GET", `${base}/notes/${note.id}`)).statusCode).toBe(404);
    }
    await call(admin, "PUT", `/api/teams/${id}/members`, { userIds: [hampter.id] });
    expect((await call(hampter, "GET", base)).json<Vault>().notes).toHaveLength(1);
    expect((await call(jane, "GET", base)).statusCode).toBe(404);
    expect((await call(jane, "GET", "/api/teams/care/vault")).statusCode).toBe(404);
    expect((await call(admin, "DELETE", `/api/teams/${id}`)).statusCode).toBe(204);
    expect((await call(hampter, "GET", base)).statusCode).toBe(404);
  });

  it("shares the company's vault with everyone but guests", async () => {
    const base = "/api/company/vault";
    const note = await addNote("Holidays", undefined, base);
    const url = `${base}/notes/${note.id}/content`;
    const saved = await call(hampter, "PUT", url, { content: "Friday", version: note.version });
    expect(saved.json<Note>().updatedBy?.name).toBe("Hampter");
    const guest = await addUser(server, "Guest", "guest");
    expect((await call(guest, "GET", base)).statusCode).toBe(403);
    // It is apart from everyone's own vault.
    expect((await call(jane, "GET", MINE)).json<Vault>().notes).toEqual([]);
  });
});
