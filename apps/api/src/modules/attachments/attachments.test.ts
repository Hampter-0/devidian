import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { eq, storedFile, taskAttachment } from "@devidian/db";
import { attachmentPath, type Attachment, type Story, type Task } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  notificationsFixture,
  type NotificationsFixture,
  type TestUser,
} from "../../testing/notifications-fixture.js";
import { addUser } from "../../testing/members-fixture.js";

let world: NotificationsFixture;
let task: Task;

interface Upload {
  place?: string;
  content?: Buffer;
  actor?: TestUser;
  on?: Task;
}

function send(name: string, { place = "task", content, actor, on = task }: Upload = {}) {
  return world.app.inject({
    method: "POST",
    url: `/api/tasks/${on.id}/attachments?name=${encodeURIComponent(name)}&place=${place}`,
    headers: {
      cookie: (actor ?? world.jane).cookie,
      "content-type": "application/octet-stream",
    },
    payload: content ?? Buffer.from("hampter"),
  });
}

async function upload(name: string, options?: Upload) {
  return (await send(name, options)).json<{ id: string }>().id;
}

async function list(on = task) {
  const response = await world.call(world.jane, "GET", `/api/tasks/${on.id}/attachments`);
  return response.json<Attachment[]>();
}

async function stories(on = task) {
  const response = await world.call(world.jane, "GET", `/api/tasks/${on.id}/stories`);
  return response.json<Story[]>();
}

async function reload(on = task) {
  const url = `/api/projects/DEV/tasks/${String(on.number)}`;
  return (await world.call(world.jane, "GET", url)).json<{ task: Task }>().task;
}

function open(id: string, headers: Record<string, string> = {}, query = "") {
  return world.app.inject({
    url: `${attachmentPath(id)}${query}`,
    headers: { cookie: world.jane.cookie, ...headers },
  });
}

function filesOnDisk() {
  const folder = join(world.dataDir, "files");
  if (!existsSync(folder)) {
    return [];
  }
  return readdirSync(folder);
}

function comment(input: object, actor = world.jane) {
  return world.call(actor, "POST", `/api/tasks/${task.id}/comments`, input);
}

beforeEach(async () => {
  world = await notificationsFixture();
  task = await world.addTask("Feed the hampter");
});

afterEach(async () => {
  await world.app.close();
});

describe("files on a task", () => {
  it("keeps a file and gives it back", async () => {
    // Larger than what other requests may send.
    const content = Buffer.alloc(3 * 1024 * 1024, "hampter ");
    const id = await upload("hampter (1).png", { content });
    expect(await list()).toMatchObject([
      { id, name: "hampter (1).png", size: content.length, place: "task" },
    ]);
    const file = await open(id);
    expect(file.rawPayload.equals(content)).toBe(true);
    expect(file.headers).toMatchObject({
      "content-type": "image/png",
      "x-content-type-options": "nosniff",
      "content-disposition": "inline; filename*=UTF-8''hampter%20%281%29.png",
    });
    const download = await open(id, {}, "?download=true");
    expect(download.headers["content-disposition"]).toContain("attachment");
    expect(await reload()).toMatchObject({
      attachmentCount: 1,
      images: [{ id, name: "hampter (1).png" }],
    });
  });

  it("sends the part a player asks for", async () => {
    const id = await upload("hampter.mp4");
    const part = await open(id, { range: "bytes=2-4" });
    expect(part.statusCode).toBe(206);
    expect(part.body).toBe("mpt");
    expect(part.headers["content-range"]).toBe("bytes 2-4/7");
    expect((await open(id, { range: "bytes=70-" })).statusCode).toBe(416);
  });

  it("never sends a page that could run", async () => {
    const page = await open(await upload("page.html"));
    expect(page.headers["content-type"]).toBe("text/plain; charset=utf-8");
    const unknown = await open(await upload("page.xhtml"));
    expect(unknown.headers["content-disposition"]).toContain("attachment");
    const svg = await open(await upload("logo.svg"));
    expect(svg.headers["content-security-policy"]).toContain("default-src 'none'");
  });

  it("is only for who can open the task", async () => {
    const outsider = await addUser(world, "Jim Doe", "member");
    const guest = await addUser(world, "Joe Doe", "guest");
    const id = await upload("secret.pdf");
    for (const actor of [outsider, guest]) {
      const code = { [outsider.id]: 404, [guest.id]: 403 }[actor.id];
      expect((await send("x.png", { actor })).statusCode).toBe(code);
      expect((await world.call(actor, "GET", attachmentPath(id))).statusCode).toBe(code);
      expect((await world.call(actor, "DELETE", `/api/attachments/${id}`)).statusCode).toBe(code);
    }
    expect((await world.app.inject({ url: attachmentPath(id) })).statusCode).toBe(401);
    expect(filesOnDisk()).toHaveLength(1);
  });

  it("refuses a file that is too large or has no name", async () => {
    const huge = await world.app.inject({
      method: "POST",
      url: `/api/tasks/${task.id}/attachments?name=huge.zip`,
      headers: {
        cookie: world.jane.cookie,
        "content-type": "application/octet-stream",
        "content-length": String(101 * 1024 * 1024),
      },
    });
    expect(huge.statusCode).toBe(413);
    expect(huge.json()).toEqual({ message: "Files can be up to 100 MB" });
    expect((await send("  ")).statusCode).toBe(400);
    const json = await world.call(world.jane, "POST", `/api/tasks/${task.id}/attachments?name=a`, {
      text: "hampter",
    });
    expect(json.statusCode).toBe(400);
    expect(await list()).toEqual([]);
  });

  it("says in the activity that it was added, until it is deleted", async () => {
    const id = await upload("hampter.png", { actor: world.john });
    const [story] = await stories();
    expect(story).toMatchObject({ kind: "attached", text: "hampter.png", attachments: [{ id }] });
    const reaction = await world.call(
      world.jane,
      "PUT",
      `/api/comments/${story?.id ?? ""}/reactions`,
      {
        emoji: "🐹",
        on: true,
      },
    );
    expect(reaction.statusCode).toBe(204);

    expect((await world.call(world.jane, "DELETE", `/api/attachments/${id}`)).statusCode).toBe(204);
    expect(await stories()).toEqual([]);
    expect(await list()).toEqual([]);
    expect(filesOnDisk()).toEqual([]);
  });

  it("tells followers once about files added together", async () => {
    await upload("one.png", { actor: world.john });
    await upload("two.png", { actor: world.john });
    expect(await world.inbox(world.jane)).toMatchObject([{ kind: "attached", text: "one.png" }]);
    await world.comment(world.jane, task, "Nice");
    expect(await world.inbox(world.john)).toMatchObject([{ kind: "commented" }]);
  });
});

describe("files in a comment", () => {
  it("waits as a draft until the comment is there", async () => {
    const id = await upload("list.txt", { place: "draft" });
    expect(await list()).toEqual([]);
    expect((await world.call(world.john, "GET", attachmentPath(id))).statusCode).toBe(404);
    expect((await comment({ text: "", attachmentIds: [id] })).statusCode).toBe(204);
    const [story] = await stories();
    expect(story).toMatchObject({ kind: "comment", text: "", attachments: [{ id }] });
    expect(await reload()).toMatchObject({ attachmentCount: 1, commentCount: 1 });
    expect(await world.inbox(world.john)).toEqual([]);
  });

  it("shows the names in the inbox when there is no text", async () => {
    await world.comment(world.john, task, "Hi");
    const ids = [
      await upload("a.txt", { place: "draft" }),
      await upload("b.txt", { place: "draft" }),
    ];
    await comment({ text: "", attachmentIds: ids });
    expect(await world.inbox(world.john)).toMatchObject([
      { kind: "commented", text: "a.txt, b.txt" },
    ]);
  });

  it("takes only your own drafts of that task", async () => {
    const theirs = await upload("a.txt", { place: "draft", actor: world.john });
    const other = await upload("b.txt", { place: "draft", on: await world.addTask("Other") });
    const attached = await upload("c.txt");
    const response = await comment({ text: "", attachmentIds: [theirs, other, attached] });
    expect(response.statusCode).toBe(404);
    expect((await stories()).map(({ kind }) => kind)).toEqual(["attached"]);
    expect((await comment({ text: " " })).statusCode).toBe(400);
  });

  it("goes with its last file when it has no text", async () => {
    const id = await upload("a.txt", { place: "draft" });
    await comment({ text: "Look", attachmentIds: [id] });
    const [story] = await stories();
    const url = `/api/comments/${story?.id ?? ""}`;
    expect((await world.call(world.john, "DELETE", `/api/attachments/${id}`)).statusCode).toBe(404);
    expect((await world.call(world.jane, "PATCH", url, { text: "" })).statusCode).toBe(204);
    await world.call(world.jane, "DELETE", `/api/attachments/${id}`);
    expect(await stories()).toEqual([]);

    await comment({ text: "Words" });
    const [words] = await stories();
    const emptied = await world.call(world.jane, "PATCH", `/api/comments/${words?.id ?? ""}`, {
      text: "",
    });
    expect(emptied.statusCode).toBe(404);
  });
});

describe("copies and leftovers", () => {
  it("copies files, images in the description and the card image", async () => {
    const attached = await upload("hampter.png");
    const inline = await upload("cage.png", { place: "inline" });
    await world.change(world.jane, task, {
      description: `![cage.png](${attachmentPath(inline)})`,
      cardImage: attached,
    });
    const copyWith = async (include: string[]) => {
      const url = `/api/tasks/${task.id}/duplicate`;
      const made = await world.call(world.jane, "POST", url, { title: "Copy", include });
      return made.json<Task>();
    };

    const copy = await copyWith(["description", "attachments"]);
    const files = await list(copy);
    const idOf = (name: string) => files.find((file) => file.name === name)?.id ?? "";
    expect(files).toHaveLength(2);
    expect(copy.cardImage).toBe(idOf("hampter.png"));
    expect(copy.description).toBe(`![cage.png](${attachmentPath(idOf("cage.png"))})`);
    expect(filesOnDisk()).toHaveLength(2);

    const bare = await copyWith([]);
    expect(await list(bare)).toEqual([]);
    expect(bare.cardImage).toBe("board");

    // The copy keeps its files when the first task goes.
    await world.call(world.jane, "DELETE", `/api/projects/DEV/tasks/${String(task.number)}`);
    await world.db.update(storedFile).set({ createdAt: new Date(0) });
    await world.services.attachments.cleanUp();
    expect((await open(idOf("hampter.png"))).body).toBe("hampter");
  });

  it("clears files of deleted tasks and drafts nobody sent", async () => {
    const draft = await upload("draft.txt", { place: "draft" });
    await upload("fresh.txt", { place: "draft" });
    const gone = await world.addTask("Gone");
    await upload("gone.txt", { on: gone });
    await world.call(world.jane, "DELETE", `/api/projects/DEV/tasks/${String(gone.number)}`);
    const old = { createdAt: new Date(0) };
    await world.db.update(storedFile).set(old);
    await world.db.update(taskAttachment).set(old).where(eq(taskAttachment.id, draft));
    await world.services.attachments.cleanUp();
    expect(filesOnDisk()).toHaveLength(1);
  });

  it("lets a board show images on its cards", async () => {
    const change = await world.call(world.jane, "PATCH", "/api/projects/DEV", { cardImages: true });
    expect(change.json()).toMatchObject({ cardImages: true });
    expect(await reload()).toMatchObject({ cardImage: "board", images: [] });
    await world.change(world.jane, task, { cardImage: "hidden" });
    expect(await reload()).toMatchObject({ cardImage: "hidden" });
  });
});
