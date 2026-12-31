import type { ChatMessage, ChatPage, ChatRoom, InboxPage } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import {
  notificationsFixture,
  type NotificationsFixture,
  type TestUser,
} from "../../testing/notifications-fixture.js";

let world: NotificationsFixture;
let jim: TestUser;

beforeEach(async () => {
  world = await notificationsFixture();
  jim = await addUser(world, "Jim Doe", "member");
});

afterEach(async () => {
  await world.app.close();
});

const rooms = async (actor: TestUser) =>
  (await world.call(actor, "GET", "/api/chat/rooms")).json<ChatRoom[]>();

async function channel(actor: TestUser) {
  const room = (await rooms(actor)).find(({ kind }) => kind === "project");
  if (!room) {
    throw new Error("No channel");
  }
  return room;
}

async function direct(actor: TestUser, others: TestUser[]) {
  const made = await world.call(actor, "POST", "/api/chat/rooms", {
    userIds: others.map(({ id }) => id),
  });
  return made.json<{ id: string }>().id;
}

const send = (actor: TestUser, roomId: string, text: string, extra: object = {}) =>
  world.call(actor, "POST", `/api/chat/rooms/${roomId}/messages`, { text, ...extra });

const say = async (actor: TestUser, roomId: string, text: string, extra: object = {}) =>
  (await send(actor, roomId, text, extra)).json<{ id: string }>().id;

const page = async (actor: TestUser, roomId: string, query = "") =>
  (await world.call(actor, "GET", `/api/chat/rooms/${roomId}/messages?${query}`)).json<ChatPage>();

const texts = ({ messages }: ChatPage) => messages.map(({ text }) => text);

function upload(actor: TestUser, roomId: string, name: string) {
  return world.app.inject({
    method: "POST",
    url: `/api/chat/rooms/${roomId}/files?name=${name}`,
    headers: { cookie: actor.cookie, "content-type": "application/octet-stream" },
    payload: "sunflower seeds",
  });
}

describe("the chats someone has", () => {
  it("has a channel for every project and team you are in", async () => {
    await world.call(world.jane, "POST", "/api/teams", { name: "Care" });
    const teams = (await world.call(world.jane, "GET", "/api/teams")).json<{ id: string }[]>();
    await world.call(world.jane, "PUT", `/api/teams/${teams[0]?.id ?? ""}/members`, {
      userIds: [world.john.id],
    });
    expect((await rooms(world.john)).map(({ kind, name }) => [kind, name])).toEqual([
      ["project", "Devidian"],
      ["team", "Care"],
    ]);
    expect((await rooms(jim)).map(({ name }) => name)).toEqual([]);
    const room = await channel(world.jane);
    expect(room.people.map(({ name }) => name)).toEqual(["Jane Doe", "John Doe"]);
    expect((await channel(world.john)).id).toBe(room.id);
  });

  it("keeps others out of a chat", async () => {
    const { id } = await channel(world.jane);
    const message = await say(world.jane, id, "Hello");
    const guest = await addUser(world, "Gus Doe", "guest");
    expect((await world.call(jim, "GET", `/api/chat/rooms/${id}/messages`)).statusCode).toBe(404);
    expect((await send(jim, id, "Me too")).statusCode).toBe(404);
    const url = `/api/chat/messages/${message}`;
    const reaction = { emoji: "👍", on: true };
    expect((await world.call(jim, "PUT", `${url}/reactions`, reaction)).statusCode).toBe(404);
    expect((await world.call(world.john, "PATCH", url, { text: "Mine" })).statusCode).toBe(404);
    expect((await world.call(world.john, "DELETE", url)).statusCode).toBe(404);
    expect((await world.call(guest, "GET", "/api/chat/rooms")).statusCode).toBe(403);
    expect((await world.call(jim, "GET", "/api/chat/search?q=Hello")).json()).toEqual([]);
  });

  it("gives the same people the same chat, which others see once something is said", async () => {
    const id = await direct(world.jane, [world.john, jim]);
    expect(await direct(jim, [world.jane, world.john])).toBe(id);
    expect((await rooms(world.john)).some((room) => room.id === id)).toBe(false);
    await say(jim, id, "Hi both");
    const room = (await rooms(world.john)).find((one) => one.id === id);
    expect(room).toMatchObject({ kind: "direct", name: "Jane Doe, Jim Doe", unread: 1 });
    const guest = await addUser(world, "Gus Doe", "guest");
    const refused = await world.call(world.jane, "POST", "/api/chat/rooms", {
      userIds: [guest.id],
    });
    expect(refused.statusCode).toBe(400);
  });
});

describe("messages", () => {
  it("gives them in pages, from any place", async () => {
    const { id } = await channel(world.jane);
    const ids: string[] = [];
    for (const text of ["one", "two", "three", "four", "five"]) {
      ids.push(await say(world.jane, id, text));
    }
    const [, two = "", three = "", four = ""] = ids;
    const newest = await page(world.jane, id, "limit=2");
    expect([texts(newest), newest.older, newest.newer]).toEqual([["four", "five"], true, false]);
    const before = await page(world.jane, id, `limit=2&before=${three}`);
    expect([texts(before), before.older]).toEqual([["one", "two"], false]);
    const after = await page(world.jane, id, `limit=2&after=${two}`);
    expect([texts(after), after.newer]).toEqual([["three", "four"], true]);
    const from = await page(world.jane, id, `limit=9&from=${four}`);
    expect([texts(from), from.older, from.newer]).toEqual([["four", "five"], true, false]);
    const around = await page(world.jane, id, `limit=2&around=${three}`);
    expect([texts(around), around.older, around.newer]).toEqual([["two", "three"], true, true]);
  });

  it("changes, answers with emoji and deletes", async () => {
    const { id } = await channel(world.jane);
    const message = await say(world.jane, id, "Helo");
    const url = `/api/chat/messages/${message}`;
    await world.call(world.jane, "PATCH", url, { text: "Hello" });
    await world.call(world.john, "PUT", `${url}/reactions`, { emoji: "👋", on: true });
    const [changed] = (await page(world.john, id)).messages;
    expect(changed).toMatchObject({
      text: "Hello",
      reactions: [{ emoji: "👋", userIds: [world.john.id] }],
    });
    expect(changed?.editedAt).not.toBeNull();
    expect((await world.call(world.jane, "PATCH", url, { text: "" })).statusCode).toBe(404);
    await world.call(world.jane, "DELETE", url);
    expect((await page(world.john, id)).messages).toEqual([]);
  });

  it("lets the owner and admins delete what anyone said, in the chats they are in", async () => {
    const { id } = await channel(world.jane);
    const url = `/api/chat/messages/${await say(world.john, id, "Buy seeds here")}`;
    expect((await world.call(world.jane, "PATCH", url, { text: "Mine" })).statusCode).toBe(404);
    expect((await world.call(world.jane, "DELETE", url)).statusCode).toBe(204);
    expect((await page(world.john, id)).messages).toEqual([]);

    const between = await direct(world.john, [jim]);
    const secret = `/api/chat/messages/${await say(world.john, between, "Our own nest")}`;
    expect((await world.call(world.jane, "DELETE", secret)).statusCode).toBe(404);

    const admin = await addUser(world, "Jill Doe", "admin");
    const both = await direct(admin, [world.john]);
    await say(admin, both, "Hi John");
    const said = `/api/chat/messages/${await say(world.john, both, "Hello")}`;
    expect((await world.call(admin, "DELETE", said)).statusCode).toBe(204);
  });

  it("keeps a thread when what it is about is deleted", async () => {
    const { id } = await channel(world.jane);
    const root = await say(world.jane, id, "Who feeds them?");
    const reply = await say(world.john, id, "Me", { parentId: root });
    await say(world.jane, id, "Thanks", { parentId: reply });
    const [shown] = (await page(world.jane, id)).messages;
    expect(shown?.replies).toMatchObject({
      count: 2,
      people: [{ name: "John Doe" }, { name: "Jane Doe" }],
    });
    await world.call(world.jane, "DELETE", `/api/chat/messages/${root}`);
    expect((await page(world.jane, id)).messages).toMatchObject([{ text: "", deleted: true }]);
    expect((await send(world.john, id, "Any time", { parentId: root })).statusCode).toBe(201);
    const thread = await world.call(world.jane, "GET", `/api/chat/rooms/${id}/threads/${root}`);
    expect(thread.json<ChatMessage[]>().map(({ text }) => text)).toEqual([
      "",
      "Me",
      "Thanks",
      "Any time",
    ]);
  });

  it("sends files, which only people in the chat can open", async () => {
    const { id } = await channel(world.jane);
    const file = (await upload(world.jane, id, "seeds.txt")).json<{ id: string }>().id;
    const url = `/api/attachments/${file}/file`;
    expect((await world.call(world.john, "GET", url)).statusCode).toBe(404);
    // Someone else's draft can't go along.
    expect((await send(world.john, id, "", { fileIds: [file] })).statusCode).toBe(404);
    const message = await say(world.jane, id, "", { fileIds: [file] });
    expect((await world.call(world.john, "GET", url)).body).toBe("sunflower seeds");
    expect((await world.call(jim, "GET", url)).statusCode).toBe(404);
    expect((await page(world.john, id)).messages[0]?.files).toMatchObject([
      { name: "seeds.txt", size: 15 },
    ]);
    const found = await world.call(world.john, "GET", "/api/chat/search?q=SEEDS");
    expect(found.json<ChatMessage[]>().map((one) => one.id)).toEqual([message]);
    await world.call(world.jane, "DELETE", `/api/chat/messages/${message}`);
    expect((await world.call(world.jane, "GET", url)).statusCode).toBe(404);
  });

  it("becomes a task, once", async () => {
    const { id } = await channel(world.jane);
    const file = (await upload(world.jane, id, "seeds.txt")).json<{ id: string }>().id;
    const message = await say(world.jane, id, "Buy seeds\n\nThe big bag", { fileIds: [file] });
    const url = `/api/chat/messages/${message}/task`;
    const input = { projectKey: "DEV", title: "Buy seeds" };
    const made = await world.call(world.john, "POST", url, input);
    expect(made.json()).toMatchObject({ projectKey: "DEV", number: 1, title: "Buy seeds" });
    const again = await world.call(world.jane, "POST", url, input);
    expect(again.json()).toEqual(made.json());
    expect((await page(world.jane, id)).messages[0]?.task).toMatchObject({ number: 1 });
    const task = (await world.call(world.jane, "GET", "/api/projects/DEV/tasks/1")).json<{
      task: { id: string; description: string };
    }>().task;
    expect(task.description).toContain("The big bag");
    expect(task.description).toContain(`/chat/${id}?message=${message}`);
    const files = await world.call(world.jane, "GET", `/api/tasks/${task.id}/attachments`);
    expect(files.json()).toMatchObject([{ name: "seeds.txt" }]);
  });
});

describe("what you haven't read", () => {
  it("counts what others wrote until you read it", async () => {
    const { id } = await channel(world.john);
    const first = await say(world.jane, id, "one");
    const second = await say(world.jane, id, "two");
    await say(world.jane, id, "in a thread", { parentId: first });
    expect((await channel(world.john)).unread).toBe(2);
    expect((await channel(world.jane)).unread).toBe(0);
    const url = `/api/chat/rooms/${id}/read`;
    await world.call(world.john, "PUT", url, { messageId: second });
    expect((await channel(world.john)).unread).toBe(0);
    await world.call(world.john, "PUT", url, { messageId: first });
    expect((await channel(world.john)).unread).toBe(0);
    await world.call(world.john, "PUT", url, { messageId: second, unread: true });
    expect((await channel(world.john)).unread).toBe(1);
  });
});

describe("notifications", () => {
  const kinds = async (actor: TestUser) =>
    (await world.inbox(actor)).map(({ kind, text, read }) => [kind, text, read]);

  it("tells who is mentioned, and nobody about the rest of a channel", async () => {
    const { id } = await channel(world.jane);
    await say(world.jane, id, "Lunch?");
    expect(await kinds(world.john)).toEqual([]);
    const message = await say(world.jane, id, "@John Doe and @Jim Doe look");
    expect(await world.inbox(world.john)).toMatchObject([
      {
        kind: "mentioned",
        text: "@John Doe and @Jim Doe look",
        chat: { roomId: id, name: "Devidian", direct: false, messageId: message, threadId: null },
      },
    ]);
    expect(await world.inbox(jim)).toEqual([]);
    const url = `/api/chat/messages/${message}`;
    await world.call(world.jane, "DELETE", url);
    expect(await world.inbox(world.john)).toEqual([]);
  });

  it("tells everyone at once, but not who muted the chat", async () => {
    const { id } = await channel(world.jane);
    const message = await say(world.jane, id, "Hi");
    const url = `/api/chat/messages/${message}`;
    await world.call(world.jane, "PATCH", url, { text: "Hi @everyone" });
    await world.call(world.jane, "PATCH", url, { text: "Hello @everyone and @John Doe" });
    expect(await kinds(world.john)).toEqual([
      ["mentioned", "Hello @everyone and @John Doe", false],
    ]);
    expect(await world.inbox(world.jane)).toEqual([]);
    expect(await world.inbox(jim)).toEqual([]);

    await world.call(world.john, "PATCH", `/api/chat/rooms/${id}`, { muted: true });
    await say(world.jane, id, "Lunch @everyone");
    expect(await kinds(world.john)).toHaveLength(1);
    await say(world.jane, id, "@everyone and @John Doe");
    expect(await kinds(world.john)).toHaveLength(2);
  });

  it("keeps one about a chat between people, gone once it is read", async () => {
    const id = await direct(world.jane, [world.john]);
    await say(world.jane, id, "Hi");
    const last = await say(world.jane, id, "Are you there?");
    expect(await kinds(world.john)).toEqual([["chat", "Are you there?", false]]);
    await world.call(world.john, "PUT", `/api/chat/rooms/${id}/read`, { messageId: last });
    expect(await kinds(world.john)).toEqual([["chat", "Are you there?", true]]);
    const unread = await world.call(world.john, "GET", "/api/inbox/unread");
    expect(unread.json<{ count: number }>().count).toBe(0);
  });

  it("tells who is in a thread about replies, unless they muted the chat", async () => {
    const { id } = await channel(world.jane);
    const root = await say(world.john, id, "Who feeds them?");
    await say(world.jane, id, "Me", { parentId: root });
    expect(await world.inbox(world.john)).toMatchObject([
      { kind: "chat", chat: { threadId: root } },
    ]);
    await world.call(world.john, "PATCH", `/api/chat/rooms/${id}`, { muted: true });
    await say(world.jane, id, "Today", { parentId: root });
    expect((await kinds(world.john)).length).toBe(1);
    await say(world.jane, id, "@John Doe tomorrow is yours", { parentId: root });
    expect((await kinds(world.john)).map(([kind]) => kind)).toEqual(["mentioned", "chat"]);
  });

  it("mails what someone hasn't read after a while", async () => {
    const id = await direct(world.jane, [world.john]);
    const message = await say(world.jane, id, "Are you **there**?");
    await world.sendMail();
    expect(world.emails).toEqual([]);
    await world.sendMail(new Date(Date.now() + 16 * 60 * 1000));
    expect(world.emails).toHaveLength(1);
    expect(world.emails[0]).toMatchObject({ subject: "Jane Doe - Jane Doe wrote" });
    expect(world.emails[0]?.text).toContain("Are you there?");
    expect(world.emails[0]?.text).toContain(`/chat/${id}?message=${message}`);
  });

  it("leaves out what someone can't open any more", async () => {
    const { id } = await channel(world.jane);
    await say(world.jane, id, "@John Doe hi");
    await world.call(world.jane, "PUT", "/api/projects/DEV/access", { memberIds: [world.jane.id] });
    const inbox = (await world.call(world.john, "GET", "/api/inbox")).json<InboxPage>();
    expect(inbox.items).toEqual([]);
  });
});
