import type { ChatMessage, ChatPage, ChatRoom, OpenNote, Poll } from "@devidian/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { addUser } from "../../testing/members-fixture.js";
import {
  notificationsFixture,
  type NotificationsFixture,
  type TestUser,
} from "../../testing/notifications-fixture.js";

const DECISIONS = "/api/projects/DEV/decisions";

let world: NotificationsFixture;

beforeEach(async () => {
  world = await notificationsFixture();
});

afterEach(async () => {
  await world.app.close();
});

const ask = async (extra: object = {}) => {
  const input = { question: "Which cage?", options: ["Wood", "Steel"], ...extra };
  return (await world.call(world.jane, "POST", DECISIONS, input)).json<Poll>();
};
const pollUrl = ({ id }: Poll) => `/api/polls/${id}`;
const optionId = ({ options }: Poll, index: number) => options[index]?.id ?? "";
const vote = (actor: TestUser, poll: Poll, ...indexes: number[]) =>
  world.call(actor, "PUT", `${pollUrl(poll)}/votes`, {
    optionIds: indexes.map((index) => optionId(poll, index)),
  });
const votesIn = ({ options }: Poll) => options.map(({ votes }) => votes);
const stranger = () => addUser(world, "Jim Doe", "member");

describe("decisions", () => {
  it("collect votes, options and arguments of everyone in the project", async () => {
    const poll = await ask();
    await vote(world.jane, poll, 0);
    const voted = (await vote(world.john, poll, 1)).json<Poll>();
    expect(votesIn(voted)).toEqual([1, 1]);
    expect(voted).toMatchObject({ voterCount: 2, mine: [optionId(poll, 1)] });
    expect(voted.options[0]?.voters.map(({ name }) => name)).toEqual(["Jane Doe"]);
    expect(votesIn((await vote(world.john, poll, 0)).json<Poll>())).toEqual([2, 0]);
    expect((await vote(world.john, poll, 0, 1)).statusCode).toBe(409);
    expect(votesIn((await vote(world.john, poll)).json<Poll>())).toEqual([1, 0]);

    await world.call(world.john, "POST", `${pollUrl(poll)}/options`, { text: "Glass" });
    const url = `${pollUrl(poll)}/options/${optionId(poll, 0)}/arguments`;
    const argued = await world.call(world.john, "POST", url, { pro: false, text: "It burns" });
    const [wood] = argued.json<Poll>().options;
    expect(wood?.arguments).toMatchObject([
      { pro: false, text: "It burns", author: { name: "John Doe" } },
    ]);
    const argument = `${pollUrl(poll)}/arguments/${wood?.arguments[0]?.id ?? ""}`;
    expect((await world.call(world.jane, "DELETE", argument)).statusCode).toBe(409);
    expect((await world.call(world.john, "DELETE", argument)).statusCode).toBe(200);

    const [listed] = (await world.call(world.jane, "GET", DECISIONS)).json<Poll[]>();
    expect(listed?.options.map(({ text }) => text)).toEqual(["Wood", "Steel", "Glass"]);
  });

  it("are made with a reason, and can be opened again", async () => {
    const poll = await ask();
    const url = `${pollUrl(poll)}/outcome`;
    const input = { optionId: optionId(poll, 1), reason: "Lasts longer" };
    const made = (await world.call(world.john, "PUT", url, input)).json<Poll>();
    expect(made).toMatchObject({
      closed: true,
      outcome: { ...input, by: { name: "John Doe" } },
    });
    expect((await vote(world.jane, poll, 0)).statusCode).toBe(409);
    const other = await ask({ question: "Which wheel?" });
    const wrong = { optionId: optionId(other, 0), reason: "" };
    expect((await world.call(world.john, "PUT", url, wrong)).statusCode).toBe(409);
    const opened = (await world.call(world.jane, "DELETE", url)).json<Poll>();
    expect(opened).toMatchObject({ closed: false, outcome: null });
    expect((await vote(world.jane, poll, 0)).statusCode).toBe(200);
  });

  it("tell the project by inbox and email", async () => {
    const poll = await ask();
    const url = `${pollUrl(poll)}/outcome`;
    const input = { optionId: optionId(poll, 0), reason: "" };
    await world.call(world.jane, "PUT", url, input);
    await world.call(world.jane, "PUT", url, { ...input, reason: "Cheaper" });
    const items = await world.inbox(world.john);
    expect(items.map(({ kind, text, decision }) => [kind, text, decision?.question])).toEqual([
      ["decision", "decided", "Which cage?"],
    ]);
    expect(await world.inbox(world.jane)).toEqual([]);
    const count = (await world.call(world.john, "GET", "/api/inbox/unread")).json<object>();
    expect(count).toMatchObject({ count: 1 });
    await world.sendMail(new Date(Date.now() + 60 * 60 * 1000));
    expect(world.emails.at(-1)?.text).toContain(`/projects/DEV/decisions?decision=${poll.id}`);
    await world.call(world.jane, "DELETE", pollUrl(poll));
    expect(await world.inbox(world.john)).toEqual([]);
  });

  it("stay hidden for who isn't in the project", async () => {
    const jim = await stranger();
    const poll = await ask();
    expect((await world.call(jim, "GET", DECISIONS)).statusCode).toBe(404);
    expect((await world.call(jim, "GET", pollUrl(poll))).statusCode).toBe(404);
    expect((await vote(jim, poll, 0)).statusCode).toBe(404);
    const guest = await addUser(world, "Ann Doe", "guest");
    expect((await world.call(guest, "GET", pollUrl(poll))).statusCode).toBe(403);
    expect((await world.call(world.jane, "GET", "/api/polls/nope")).statusCode).toBe(404);
  });

  it("can be anonymous and end by themselves", async () => {
    const poll = await ask({ anonymous: true, multiple: true });
    const voted = (await vote(world.john, poll, 0, 1)).json<Poll>();
    expect(votesIn(voted)).toEqual([1, 1]);
    expect(voted.options.flatMap(({ voters }) => voters)).toEqual([]);
    const over = await ask({ closesAt: new Date(Date.now() - 1000).toISOString() });
    expect(over.closed).toBe(true);
    expect((await vote(world.john, over, 0)).statusCode).toBe(409);
    const opened = await world.call(world.john, "PATCH", pollUrl(over), { closed: false });
    expect(opened.json()).toMatchObject({ closed: false, closesAt: null });
  });
});

describe("a poll in a chat", () => {
  async function send(extra: object = {}) {
    const rooms = (await world.call(world.jane, "GET", "/api/chat/rooms")).json<ChatRoom[]>();
    const room = rooms.find(({ project }) => project?.key === "DEV");
    const url = `/api/chat/rooms/${room?.id ?? ""}/messages`;
    const poll = { question: "Pizza?", options: ["Yes", "No"], ...extra };
    const made = await world.call(world.jane, "POST", url, { text: "", poll });
    const read = async (actor: TestUser): Promise<ChatMessage | undefined> =>
      (await world.call(actor, "GET", url)).json<ChatPage>().messages.at(-1);
    return { id: made.json<{ id: string }>().id, read };
  }

  it("goes along with its message", async () => {
    const { id, read } = await send();
    const asked = (await read(world.john))?.poll;
    expect(asked).toMatchObject({ question: "Pizza?", mayEdit: false });
    if (!asked) {
      throw new Error("There should be a poll");
    }
    await vote(world.john, asked, 0);
    expect((await read(world.jane))?.poll).toMatchObject({ voterCount: 1, mayEdit: true });
    const add = { text: "Maybe" };
    const url = `${pollUrl(asked)}/options`;
    expect((await world.call(world.john, "POST", url, add)).statusCode).toBe(403);
    const close = { closed: true };
    expect((await world.call(world.john, "PATCH", pollUrl(asked), close)).statusCode).toBe(403);
    expect((await world.call(world.jane, "PATCH", pollUrl(asked), close)).statusCode).toBe(200);
    const found = await world.call(world.john, "GET", "/api/chat/search?q=pizza");
    expect(found.json<ChatMessage[]>()).toHaveLength(1);
    await world.call(world.jane, "DELETE", `/api/chat/messages/${id}`);
    expect((await world.call(world.john, "GET", pollUrl(asked))).statusCode).toBe(404);
  });

  it("needs two options, unless others can add them", async () => {
    expect((await send({ options: ["Yes"] })).id).toBeUndefined();
    expect((await send({ options: ["Yes", "yes"] })).id).toBeUndefined();
    const { read } = await send({ options: [], open: true });
    const asked = (await read(world.john))?.poll;
    const url = `/api/polls/${asked?.id ?? ""}/options`;
    const added = await world.call(world.john, "POST", url, { text: "Pasta" });
    expect(added.json<Poll>().options.map(({ text }) => text)).toEqual(["Pasta"]);
  });
});

describe("a poll in a note", () => {
  const poll = { question: "Good plan?", options: ["Yes", "No"] };

  async function noteIn(vault: string) {
    const url = `${vault}/notes`;
    return (await world.call(world.jane, "POST", url, { title: "Plan" })).json<OpenNote>().id;
  }

  it("is for who can open the note", async () => {
    const noteId = await noteIn("/api/projects/DEV/vault");
    const made = (
      await world.call(world.jane, "POST", "/api/polls", { noteId, poll })
    ).json<Poll>();
    expect(made).toMatchObject({ noteId, projectKey: null, mayEdit: true });
    expect((await vote(world.john, made, 0)).json()).toMatchObject({ voterCount: 1 });
    expect((await vote(await stranger(), made, 0)).statusCode).toBe(404);
    const own = await noteIn("/api/vault");
    const refused = await world.call(world.john, "POST", "/api/polls", { noteId: own, poll });
    expect(refused.statusCode).toBe(404);
    expect((await world.call(world.jane, "DELETE", pollUrl(made))).statusCode).toBe(204);
  });
});
