import { eq, project, task } from "@devidian/db";
import type { Note, SearchResults, Task } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import {
  notificationsFixture,
  type NotificationsFixture,
  type TestUser,
} from "../../testing/notifications-fixture.js";

let world: NotificationsFixture;

beforeEach(async () => {
  world = await notificationsFixture();
});

afterEach(async () => {
  await world.app.close();
});

const ask = (actor: TestUser, q: string) =>
  world.call(actor, "GET", `/api/search?q=${encodeURIComponent(q)}`);

async function search(actor: TestUser, q: string) {
  return (await ask(actor, q)).json<SearchResults>();
}

async function titles(actor: TestUser, q: string) {
  return (await search(actor, q)).tasks.map(({ title }) => title);
}

async function addNote(actor: TestUser, base: string, title: string, content = "") {
  const made = await world.call(actor, "POST", `${base}/notes`, { title, folderId: null });
  const note = made.json<Note>();
  await world.call(actor, "PUT", `${base}/notes/${note.id}/content`, { content, version: 1 });
  return note;
}

function upload(actor: TestUser, url: string, name: string) {
  return world.app.inject({
    method: "POST",
    url: `${url}?name=${encodeURIComponent(name)}`,
    headers: { cookie: actor.cookie, "content-type": "application/octet-stream" },
    payload: Buffer.from("hampter"),
  });
}

describe("searching tasks", () => {
  it("looks in names, descriptions and comments, names first", async () => {
    const cage = await world.addTask("Clean the cage");
    await world.addTask("Buy hay", { description: "For under the **cage**" });
    await world.addTask("Feed the hampter");
    await world.comment(world.john, cage, "Use the green soap");

    const { tasks } = await search(world.jane, "CAGE");
    expect(tasks).toMatchObject([
      { title: "Clean the cage", excerpt: "" },
      { title: "Buy hay", excerpt: "For under the cage" },
    ]);
    // Words may be in any order and in different places.
    const [found] = (await search(world.jane, "soap cage")).tasks;
    expect(found).toMatchObject({ title: "Clean the cage", excerpt: "Use the green soap" });
    expect(await titles(world.jane, "cage wheel")).toEqual([]);
    expect(await titles(world.jane, "%")).toEqual([]);
  });

  it("finds a task by its number", async () => {
    await world.addTask("Build 2 wheels");
    await world.addTask("Feed the hampter");
    expect(await titles(world.jane, "dev-2")).toEqual(["Feed the hampter"]);
    expect(await titles(world.jane, "2")).toEqual(["Feed the hampter", "Build 2 wheels"]);
    expect(await titles(world.jane, "999999999999")).toEqual([]);
  });

  it("puts finished tasks last", async () => {
    await world.addTask("Cage one");
    await world.addTask("Cage two", { completed: true });
    expect(await titles(world.jane, "cage")).toEqual(["Cage one", "Cage two"]);
  });

  it("leaves out what someone can't open, however many there are", async () => {
    await world.call(world.jane, "POST", "/api/projects", {
      name: "Secret",
      key: "SEC",
      color: "#7c5cff",
    });
    await world.addTask("Wheel for everyone");
    const [secret] = await world.db.select().from(project).where(eq(project.key, "SEC"));
    const rows = Array.from({ length: 105 }, (_, index) => ({
      projectId: secret?.id ?? "",
      number: index + 1,
      title: "Secret wheel",
      position: index,
    }));
    await world.db.insert(task).values(rows);
    expect(await titles(world.john, "wheel")).toEqual(["Wheel for everyone"]);
    expect(await titles(world.jane, "wheel")).toHaveLength(20);
  });
});

describe("searching notes", () => {
  it("looks in every vault someone can open", async () => {
    await addNote(world.jane, "/api/vault", "Cage plan");
    await addNote(world.jane, "/api/projects/DEV/vault", "Food", "Hay for the cage");
    await addNote(world.john, "/api/company/vault", "Cage rules");
    await addNote(world.john, "/api/vault", "Secret cage");

    const { notes } = await search(world.jane, "cage");
    expect(notes.map(({ title, home, excerpt }) => [title, home.kind, excerpt])).toEqual([
      ["Cage rules", "company", ""],
      ["Cage plan", "own", ""],
      ["Food", "project", "Hay for the cage"],
    ]);
  });

  it("finds only the shared notes of someone else's vault", async () => {
    const shared = await addNote(world.jane, "/api/vault", "Shared cage");
    await addNote(world.jane, "/api/vault", "Private cage");
    await world.call(world.jane, "POST", "/api/vault/shares", {
      target: { noteId: shared.id },
      personIds: [world.john.id],
      level: "viewer",
    });
    const { notes } = await search(world.john, "cage");
    expect(notes.map(({ title }) => title)).toEqual(["Shared cage"]);
  });
});

describe("searching files", () => {
  it("finds them on tasks and in notes", async () => {
    const { id: taskId }: Task = await world.addTask("Clean the cage");
    await upload(world.jane, `/api/tasks/${taskId}/attachments`, "cage photo.png");
    const added = await upload(world.jane, "/api/vault/files", "cage plan.pdf");
    const { id } = added.json<{ id: string }>();
    const path = `![cage plan.pdf](/api/attachments/${id}/file)`;
    const note = await addNote(world.jane, "/api/vault", "Plans", path);

    const { files } = await search(world.jane, "cage");
    expect(files).toMatchObject([
      { id, name: "cage plan.pdf", size: 7, task: null, note: { id: note.id, title: "Plans" } },
      { name: "cage photo.png", task: { title: "Clean the cage" }, note: null },
    ]);
    const forJohn = await search(world.john, "cage");
    expect(forJohn.files.map(({ name }) => name)).toEqual(["cage photo.png"]);
  });
});

describe("the search address", () => {
  it("finds archived projects", async () => {
    await world.call(world.jane, "PATCH", "/api/projects/DEV", { archived: true });
    const { archivedProjects } = await search(world.jane, "devid");
    expect(archivedProjects).toEqual([{ key: "DEV", name: "Devidian", color: "#7c5cff" }]);
  });

  it("needs words, and isn't for guests", async () => {
    const guest = await addUser(world, "Jim Doe", "guest");
    expect((await ask(world.jane, " ")).statusCode).toBe(400);
    expect((await ask(guest, "cage")).statusCode).toBe(403);
    expect((await world.app.inject({ url: "/api/search?q=cage" })).statusCode).toBe(401);
  });
});
