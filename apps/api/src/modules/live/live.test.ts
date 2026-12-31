import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import { LIVE_HEADER, liveEventSchema, type LiveEvent } from "@devidian/shared";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { WebSocket } from "ws";
import * as Y from "yjs";
import { addUser } from "../../testing/members-fixture.js";
import { createTestServer, testEnv } from "../../testing/test-server.js";

type Server = Awaited<ReturnType<typeof createTestServer>>;
type User = Awaited<ReturnType<typeof addUser>>;

let server: Server;
let jane: User;
let john: User;
let guest: User;
let address: string;
const open: WebSocket[] = [];

beforeAll(async () => {
  server = await createTestServer();
  jane = await addUser(server, "Jane Doe", "owner");
  john = await addUser(server, "John Doe", "member");
  guest = await addUser(server, "Gary Guest", "guest");
  await server.app.listen({ port: 0, host: "127.0.0.1" });
  address = `ws://127.0.0.1:${String((server.app.server.address() as AddressInfo).port)}/api/live`;
  await post(jane, "/api/projects", {
    name: "Hampter",
    key: "HAM",
    color: "#7c5cff",
    memberIds: [jane.id, john.id],
    teamIds: [],
  });
  await post(jane, "/api/projects", {
    name: "Secret",
    key: "SEC",
    color: "#7c5cff",
    memberIds: [jane.id],
    teamIds: [],
  });
});

afterAll(async () => {
  await server.app.close();
});

async function send(
  method: "POST" | "PATCH" | "DELETE",
  user: User,
  url: string,
  payload?: object,
  from?: string,
) {
  const headers = { cookie: user.cookie, ...(from && { [LIVE_HEADER]: from }) };
  const response = await server.app.inject({ method, url, headers, payload });
  expect(response.statusCode, response.body).toBeLessThan(300);
  if (!response.body) {
    return {} as { id: string; number: number };
  }
  return response.json<{ id: string; number: number }>();
}

const post = (user: User, url: string, payload?: object, from?: string) =>
  send("POST", user, url, payload, from);

// A page someone has open.
async function visit(user: User, places: string[]) {
  const socket = new WebSocket(address, {
    headers: { cookie: user.cookie, origin: new URL(testEnv.APP_URL).origin },
  });
  open.push(socket);
  const heard: LiveEvent[] = [];
  socket.on("message", (data) => {
    heard.push(liveEventSchema.parse(JSON.parse((data as Buffer).toString())));
  });
  await expect.poll(() => heard[0]?.type).toBe("ready");
  const { id } = heard[0] as { id: string };
  const watched = vi.spyOn(server.services.live.hub, "watch");
  socket.send(JSON.stringify({ type: "watch", places }));
  // What changes before this goes unheard.
  await expect.poll(() => watched.mock.calls.some(([page]) => page.id === id)).toBe(true);
  return {
    socket,
    heard,
    id,
    changes: () => heard.filter((event) => event.type === "changed"),
    visitors: (place: string) =>
      heard
        .filter((event) => event.type === "visitors")
        .filter((event) => event.place === place)
        .at(-1)
        ?.visitors.map(({ person }) => person.name),
  };
}

function refused(headers: Record<string, string>) {
  return new Promise<number | undefined>((resolve) => {
    const socket = new WebSocket(address, { headers });
    socket.on("error", () => undefined);
    socket.on("unexpected-response", (_request, response) => {
      resolve(response.statusCode);
    });
  });
}

test("tells other pages about a change, but not the one that made it", async () => {
  const mine = await visit(jane, ["project:HAM", "tasks"]);
  const theirs = await visit(john, ["project:HAM"]);
  await expect.poll(() => theirs.visitors("project:HAM")).toEqual(["Jane Doe", "John Doe"]);

  const task = await post(jane, "/api/projects/HAM/tasks", { title: "Feed" }, mine.id);
  await expect.poll(theirs.changes).toHaveLength(1);
  expect(theirs.changes()[0]).toMatchObject({ place: "project:HAM" });

  await send(
    "PATCH",
    john,
    `/api/projects/ham/tasks/${String(task.number)}`,
    { title: "Feed it" },
    theirs.id,
  );
  await expect.poll(mine.changes).toHaveLength(2);
  expect(mine.changes()).toContainEqual({
    type: "changed",
    place: "project:HAM",
    taskIds: [task.id],
  });
  expect(theirs.changes()).toHaveLength(1);
  mine.socket.close();
  await expect.poll(() => theirs.visitors("project:HAM")).toEqual(["John Doe"]);
  theirs.socket.close();
});

test("tells every project a task was in, also when it is deleted", async () => {
  const task = await post(jane, "/api/projects/HAM/tasks", { title: "Clean" });
  const url = `/api/tasks/${task.id}/projects/SEC`;
  const response = await server.app.inject({
    method: "PUT",
    url,
    headers: { cookie: jane.cookie },
    payload: {},
  });
  expect(response.statusCode).toBeLessThan(300);
  const page = await visit(jane, ["project:SEC"]);
  await expect.poll(() => page.visitors("project:SEC")).toEqual(["Jane Doe"]);
  await post(john, `/api/tasks/${task.id}/comments`, { text: "Done?" });
  await expect.poll(page.changes).toHaveLength(1);
  await send("DELETE", jane, `/api/projects/HAM/tasks/${String(task.number)}`);
  await expect.poll(page.changes).toHaveLength(2);
  page.socket.close();
});

test("says nothing about what someone can't open", async () => {
  const board = `board:SEC:${randomUUID()}`;
  const page = await visit(john, [
    "project:SEC",
    "poker:SEC",
    board,
    `note:${randomUUID()}`,
    "tasks",
  ]);
  const visitor = await visit(guest, ["project:HAM", "tasks"]);
  await post(jane, "/api/projects/SEC/labels", { name: "hidden", color: "#7c5cff" });
  await expect.poll(page.changes).toEqual([{ type: "changed", place: "tasks", taskIds: [] }]);
  await expect.poll(visitor.changes).toHaveLength(1);
  expect([...page.heard, ...visitor.heard].some(({ type }) => type === "visitors")).toBe(false);
  page.socket.close();
  visitor.socket.close();
});

test("passes on where someone points, and nothing that was refused", async () => {
  const one = await visit(jane, ["project:HAM"]);
  const other = await visit(john, ["project:HAM"]);
  await expect.poll(() => one.visitors("project:HAM")).toHaveLength(2);
  const point = { type: "pointer", place: "project:HAM", pointer: { x: 12, y: 30 } };
  one.socket.send(JSON.stringify(point));
  await expect.poll(() => other.heard).toContainEqual({ ...point, id: one.id });
  one.socket.send("not json");
  one.socket.send(JSON.stringify({ ...point, place: "project:SEC" }));
  other.socket.send(JSON.stringify({ ...point, pointer: null }));
  await expect.poll(() => one.heard).toContainEqual({ ...point, pointer: null, id: other.id });
  expect(other.heard.filter(({ type }) => type === "pointer")).toHaveLength(1);
  one.socket.close();
  other.socket.close();
});

test("tells someone at once that their inbox has something new", async () => {
  const page = await visit(john, []);
  const task = await post(jane, "/api/projects/HAM/tasks", { title: "Brush" });
  await send("PATCH", jane, `/api/projects/HAM/tasks/${String(task.number)}`, {
    assigneeIds: [john.id],
  });
  await expect.poll(() => page.heard).toContainEqual({ type: "inbox" });
  page.socket.close();
});

test("lets nobody in without a session, or from another site", async () => {
  const origin = new URL(testEnv.APP_URL).origin;
  expect(await refused({ origin })).toBe(401);
  expect(await refused({ origin: "https://example.com", cookie: jane.cookie })).toBe(403);
  expect(await refused({ cookie: jane.cookie })).toBe(403);
});

const fromText = (text: string) => new Uint8Array(Buffer.from(text, "base64"));

function textWith(words: string) {
  const doc = new Y.Doc();
  doc.getText("t").insert(0, words);
  return doc;
}

const stateOf = (doc: Y.Doc) => Buffer.from(Y.encodeStateAsUpdate(doc)).toString("base64");

test("lets people write in a note together, and readers only read", async () => {
  const note = await post(jane, "/api/vault/notes", { title: "Shared" });
  const place = `note:${note.id}`;
  const url = "/api/vault/shares";
  await post(jane, url, {
    target: { noteId: note.id },
    personIds: [john.id],
    level: "viewer",
  });
  const mine = await visit(jane, [place]);
  const reader = await visit(john, [place]);
  const join = { type: "join", place, origin: null, update: null };

  reader.socket.send(JSON.stringify(join));
  await expect
    .poll(() => reader.heard)
    .toContainEqual({ type: "joined", place, origin: null, update: null });
  mine.socket.send(JSON.stringify(join));
  await expect.poll(() => mine.heard.some(({ type }) => type === "joined")).toBe(true);

  const doc = textWith("Feed");
  mine.socket.send(JSON.stringify({ type: "write", place, update: stateOf(doc) }));
  const joined = () =>
    reader.heard.filter((event) => event.type === "joined").find(({ update }) => update !== null);
  await expect.poll(joined).toBeDefined();
  const theirs = new Y.Doc();
  Y.applyUpdate(theirs, fromText(joined()?.update ?? ""));
  expect(theirs.getText("t").toJSON()).toBe("Feed");

  theirs.getText("t").insert(0, "Never ");
  reader.socket.send(JSON.stringify({ type: "write", place, update: stateOf(theirs) }));
  doc.getText("t").insert(4, " them");
  mine.socket.send(JSON.stringify({ type: "write", place, update: stateOf(doc) }));
  await expect.poll(() => reader.heard.some(({ type }) => type === "write")).toBe(true);
  expect(mine.heard.some(({ type }) => type === "write")).toBe(false);

  const again = await visit(jane, [place]);
  again.socket.send(JSON.stringify(join));
  await expect.poll(() => again.heard.find(({ type }) => type === "joined")).toBeDefined();
  const last = again.heard.filter((event) => event.type === "joined").at(-1);
  const seen = new Y.Doc();
  Y.applyUpdate(seen, fromText(last?.update ?? ""));
  expect(seen.getText("t").toJSON()).toBe("Feed them");
  for (const { socket } of [mine, reader, again]) {
    socket.close();
  }
});

test("keeps strangers out of a note", async () => {
  const note = await post(jane, "/api/vault/notes", { title: "Private" });
  const place = `note:${note.id}`;
  const page = await visit(john, [place, "tasks"]);
  page.socket.send(JSON.stringify({ type: "join", place, origin: null, update: null }));
  await post(jane, "/api/projects/HAM/tasks", { title: "Wait" });
  await expect.poll(page.changes).toHaveLength(1);
  expect(page.heard.some(({ type }) => type === "visitors")).toBe(false);
  expect(page.heard).toContainEqual({ type: "joined", place, origin: null, update: null });
  page.socket.close();
});

test("shows an assistant that works with someone's token, only to who can see the project", async () => {
  const open = await visit(john, ["project:HAM"]);
  const outside = await visit(john, ["project:SEC"]);
  const created = await server.app.inject({
    method: "POST",
    url: "/api/api-tokens",
    headers: { cookie: jane.cookie },
    payload: { name: "Assistant", access: "write", days: 30 },
  });
  const { secret } = created.json<{ secret: string }>();
  for (const project of ["HAM", "SEC"]) {
    const params = { name: "get_project", arguments: { project } };
    const answer = await server.app.inject({
      method: "POST",
      url: "/api/mcp",
      headers: {
        authorization: `Bearer ${secret}`,
        accept: "application/json, text/event-stream",
      },
      payload: { jsonrpc: "2.0", id: 1, method: "tools/call", params },
    });
    expect(answer.statusCode).toBe(200);
  }
  await expect
    .poll(() => open.heard.at(-1))
    .toMatchObject({
      type: "visitors",
      visitors: [{ person: { name: "John Doe" } }, { assistant: { name: "AI assistant" } }],
    });
  expect(outside.visitors("project:SEC")).toBeUndefined();
  open.socket.close();
  outside.socket.close();
});
