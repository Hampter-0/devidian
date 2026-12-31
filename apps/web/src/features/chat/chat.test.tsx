import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ChatMessage, ChatRoom } from "@devidian/shared";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeMessage, fakeRoom } from "../../testing/fake-chat.js";
import { fakeNotification } from "../../testing/fake-inbox.js";
import { installFakeLive } from "../../testing/fake-live.js";
import { fakeMember } from "../../testing/fake-members.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeTask } from "../../testing/fake-tasks.js";
import { write } from "../../testing/rich-text.js";

const me = { id: testUser.id, name: testUser.name, image: null };
const john = { id: "00000000-0000-4000-8000-000000000002", name: "John Doe", image: null };
const at = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

let api: ReturnType<typeof installFakeApi>;
let live: ReturnType<typeof installFakeLive>;
let channel: ChatRoom;
let direct: ChatRoom;
let hello: ChatMessage;
let mine: ChatMessage;

beforeEach(() => {
  localStorage.clear();
  document.hasFocus = () => true;
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  channel = fakeRoom("Hampter cage", {
    kind: "project",
    project: { key: "CAGE", color: "#7c5cff" },
    people: [me, john],
    readAt: at(5),
    unread: 1,
  });
  direct = fakeRoom("John Doe", { people: [me, john] });
  hello = fakeMessage(channel, john, "Who feeds the **hampter**? See CAGE-1", { createdAt: at(2) });
  mine = fakeMessage(channel, me, "I did yesterday", { createdAt: at(24 * 60 + 5) });
  api = installFakeApi({
    projects: [fakeProject("Hampter cage", "CAGE", { memberIds: [testUser.id] })],
    members: [
      { ...fakeMember("Jane Doe", "owner"), id: testUser.id },
      { ...fakeMember("John Doe", "member"), id: john.id },
      fakeMember("Jim Doe", "guest"),
    ],
    tasks: [fakeTask("CAGE", 1, "Feed the hampter")],
    chatRooms: [channel, direct],
    chatMessages: [mine, hello],
  });
  live = installFakeLive();
});

afterEach(cleanup);

async function message(name: string, index = 0) {
  const row = await waitFor(() => {
    const found = screen.getAllByRole("article", { name: `Message from ${name}` })[index];
    if (!found) {
      throw new Error(`No message ${String(index)} from ${name}`);
    }
    return found;
  }, slow);
  return within(row);
}

const composer = (name = "Message Hampter cage") => screen.findByRole("textbox", { name }, slow);

const sentTo = (method: string, part: string) =>
  api.requests.filter((one) => one.method === method && one.url.includes(part));

async function openMenu(row: Awaited<ReturnType<typeof message>>, item: string) {
  fireEvent.pointerDown(row.getByRole("button", { name: "Message actions" }), {
    button: 0,
    ctrlKey: false,
  });
  fireEvent.click(await screen.findByRole("menuitem", { name: item }));
}

describe("naming everyone", () => {
  it("is offered after the people and stands out in a message", async () => {
    api.chatMessages.push(fakeMessage(channel, john, "Lunch @everyone"));
    renderApp(`/chat/${channel.id}`);
    await composer();
    expect((await screen.findByText("@everyone", {}, slow)).dataset.mention).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Mention someone" }));
    const names = within(await screen.findByRole("listbox", { name: "Mention" }));
    const everyone = names.getAllByRole("option").at(-1);
    expect(everyone?.textContent).toBe("everyoneAll in this chat");
  });
});

describe("the chats", () => {
  it("lists them with what is unread, and opens one", async () => {
    renderApp("/chat");
    expect(await screen.findByRole("link", { name: "Chat, 1 unread" }, slow)).toBeDefined();
    fireEvent.click(await screen.findByRole("link", { name: "Hampter cage, 1 unread" }));
    expect((await message("John Doe")).getByText("hampter").tagName).toBe("STRONG");
    await waitFor(() => {
      expect(screen.queryByRole("link", { name: "Chat, 1 unread" })).toBeNull();
    });
    expect(sentTo("PUT", "/read")[0]?.body).toEqual({ messageId: hello.id });
  });

  it("starts one with people who can chat", async () => {
    const router = renderApp("/chat");
    fireEvent.click(await screen.findByRole("button", { name: "New message" }, slow));
    const dialog = within(await screen.findByRole("dialog", { name: "New message" }));
    expect(dialog.queryByRole("checkbox", { name: "Jim Doe" })).toBeNull();
    fireEvent.click(dialog.getByRole("checkbox", { name: "John Doe" }));
    fireEvent.click(dialog.getByRole("button", { name: "Open chat" }));
    await waitFor(() => {
      expect(router.state.location.pathname).toMatch(/^\/chat\/.+/);
    });
    expect(sentTo("POST", "/api/chat/rooms")[0]?.body).toEqual({ userIds: [john.id] });
  });

  it("finds messages in all of them", async () => {
    const router = renderApp("/chat");
    const box = await screen.findByRole("searchbox", { name: "Search messages" }, slow);
    fireEvent.change(box, { target: { value: "yesterday" } });
    const found = within(await screen.findByRole("list", { name: "Found messages" }));
    fireEvent.click(found.getByRole("link", { name: /I did yesterday/ }));
    await waitFor(() => {
      expect(router.state.location.search).toEqual({ message: mine.id });
    });
  });

  it("aren't there for guests", async () => {
    api.role = "guest";
    const router = renderApp("/chat");
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/");
    }, slow);
    expect(screen.queryByRole("link", { name: /^Chat/ })).toBeNull();
    expect(sentTo("GET", "/api/chat")).toHaveLength(0);
  });

  it("are on the page of the project too", async () => {
    renderApp("/projects/CAGE/chat");
    expect((await message("John Doe")).getByText(/feeds/)).toBeDefined();
  });

  it("are there right away for a project the list doesn't have yet", async () => {
    api.chatRooms = [direct];
    const router = renderApp("/chat");
    await screen.findByRole("link", { name: /^John Doe/ }, slow);
    api.chatRooms = [channel, direct];
    await router.navigate({ to: "/projects/$key/chat", params: { key: "CAGE" } });
    expect((await message("John Doe")).getByText(/feeds/)).toBeDefined();
    expect(screen.queryByText(/An archived project/)).toBeNull();
  });

  it("are gone while the project is archived", async () => {
    api.projects = [fakeProject("Hampter cage", "CAGE", { archived: true })];
    renderApp("/projects/CAGE/chat");
    expect(await screen.findByText(/An archived project has no chat/, {}, slow)).toBeDefined();
  });

  it("open from the inbox at the message", async () => {
    api.notifications = [
      fakeNotification("chat", null, {
        text: "Who feeds the hampter?",
        chat: {
          roomId: channel.id,
          name: channel.name,
          direct: false,
          messageId: hello.id,
          threadId: mine.id,
        },
      }),
    ];
    const router = renderApp("/inbox");
    fireEvent.click(await screen.findByRole("button", { name: "Open Hampter cage" }, slow));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/chat/${channel.id}`);
    });
    expect(router.state.location.search).toEqual({ message: hello.id, thread: mine.id });
  });
});

describe("a chat", () => {
  const open = (search = "") => renderApp(`/chat/${channel.id}${search}`);

  it("shows what is new and links to tasks", async () => {
    open();
    const row = await message("John Doe");
    expect(row.getByRole("link", { name: "CAGE-1" }).getAttribute("href")).toBe("/tasks/CAGE-1");
    expect(screen.getAllByRole("separator", { name: "New" })).toHaveLength(1);
  });

  it("sends with Enter and starts a new line with Shift+Enter", async () => {
    open();
    const box = await composer();
    write(box, "On my way");
    fireEvent.keyDown(box, { key: "Enter", shiftKey: true });
    expect(sentTo("POST", "/messages")).toHaveLength(0);
    fireEvent.keyDown(box, { key: "Enter" });
    expect((await message("Jane Doe", 1)).getByText(/On my way/)).toBeDefined();
    await waitFor(() => {
      expect(box.textContent).toBe("");
    });
  });

  it("keeps what you wrote when you look elsewhere", async () => {
    const router = open();
    write(await composer(), "Half a tho");
    await router.navigate({ to: "/chat/$roomId", params: { roomId: direct.id } });
    expect((await composer("Message John Doe")).textContent).toBe("");
    await router.navigate({ to: "/chat/$roomId", params: { roomId: channel.id } });
    const box = await composer();
    expect(box.textContent).toBe("Half a tho");
    fireEvent.keyDown(box, { key: "Enter" });
    await message("Jane Doe", 1);
  });

  it("changes your last message with the arrow up", async () => {
    open();
    await message("John Doe");
    fireEvent.keyDown(await composer(), { key: "ArrowUp" });
    const box = await composer("Edit message");
    write(box, ", twice");
    fireEvent.keyDown(box, { key: "Enter" });
    const row = await message("Jane Doe");
    expect(await row.findByText("I did yesterday, twice")).toBeDefined();
    expect(row.getByText("(edited)")).toBeDefined();
  });

  it("deletes messages of others as the owner, without changing them", async () => {
    open();
    const row = await message("John Doe");
    await openMenu(row, "Delete message");
    fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
    await waitFor(() => {
      expect(sentTo("DELETE", hello.id)).toHaveLength(1);
    });
  });

  it("deletes your own messages only as a member", async () => {
    api.role = "member";
    open();
    const theirs = await message("John Doe");
    fireEvent.pointerDown(theirs.getByRole("button", { name: "Message actions" }), {
      button: 0,
      ctrlKey: false,
    });
    await screen.findByRole("menuitem", { name: "Copy link" });
    expect(screen.queryByRole("menuitem", { name: "Delete message" })).toBeNull();
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
    await openMenu(await message("Jane Doe"), "Delete message");
    fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
    await waitFor(() => {
      expect(screen.queryByText("I did yesterday")).toBeNull();
    });
  });

  it("reacts and takes that back", async () => {
    open();
    const row = await message("John Doe");
    fireEvent.click(row.getByRole("button", { name: "React with 👍" }));
    const [lit] = await row.findAllByRole("button", { name: "React with 👍", pressed: true });
    if (lit) {
      fireEvent.click(lit);
    }
    await waitFor(() => {
      expect(row.queryByRole("button", { name: "React with 👍", pressed: true })).toBeNull();
    });
  });

  it("talks in a thread", async () => {
    open();
    const row = await message("John Doe");
    fireEvent.click(row.getByRole("button", { name: "Reply in thread" }));
    const thread = within(await screen.findByRole("complementary", { name: "Thread" }));
    const box = await thread.findByRole("textbox", { name: "Reply" }, slow);
    write(box, "Me!");
    fireEvent.keyDown(box, { key: "Enter" });
    expect(await thread.findByText("Me!")).toBeDefined();
    expect(await row.findByRole("button", { name: /1 reply/ })).toBeDefined();
    fireEvent.click(thread.getByRole("button", { name: "Close thread" }));
    await waitFor(() => {
      expect(screen.queryByRole("complementary", { name: "Thread" })).toBeNull();
    });
  });

  it("makes a task of a message", async () => {
    open();
    const row = await message("John Doe");
    await openMenu(row, "Make a task");
    const dialog = within(await screen.findByRole("dialog", { name: "Make a task" }));
    const name = dialog.getByRole<HTMLInputElement>("textbox", { name: "Name" });
    expect(name.value).toBe("Who feeds the hampter? See CAGE-1");
    fireEvent.change(name, { target: { value: "" } });
    fireEvent.click(dialog.getByRole("button", { name: "Make task" }));
    expect(await dialog.findByText("Give the task a name")).toBeDefined();
    fireEvent.change(name, { target: { value: "Clean up" } });
    fireEvent.click(dialog.getByRole("button", { name: "Make task" }));
    expect(await row.findByRole("link", { name: /CAGE-2.*Clean up/ })).toBeDefined();
  });

  it("marks as unread from a message on", async () => {
    open();
    const row = await message("John Doe");
    await waitFor(() => {
      expect(sentTo("PUT", "/read")).toHaveLength(1);
    });
    await openMenu(row, "Mark as unread");
    await waitFor(() => {
      expect(sentTo("PUT", "/read")[1]?.body).toEqual({ messageId: hello.id, unread: true });
    });
    expect(await screen.findByRole("link", { name: "Chat, 1 unread" })).toBeDefined();
  });

  it("mutes", async () => {
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Mute this chat" }, slow));
    expect(await screen.findByRole("button", { name: "Unmute this chat" })).toBeDefined();
  });

  it("sends files along", async () => {
    open();
    const box = await composer();
    const form = box.closest("form");
    if (!form) {
      throw new Error("No form");
    }
    const file = new File(["hay"], "cage.pdf");
    fireEvent.drop(form, { dataTransfer: { files: [file], types: ["Files"] } });
    expect(await within(form).findByText("cage.pdf")).toBeDefined();
    const send = within(form).getByRole<HTMLButtonElement>("button", { name: "Send" });
    await waitFor(() => {
      expect(send.disabled).toBe(false);
    });
    fireEvent.click(send);
    const row = await message("Jane Doe", 1);
    expect(row.getByRole("button", { name: "Open cage.pdf" })).toBeDefined();
  });

  it("follows what others write, without a line above it", async () => {
    open();
    await message("John Doe");
    api.chatMessages.push(fakeMessage(channel, john, "Never mind"));
    live.say({ type: "chat", roomId: channel.id });
    expect((await message("John Doe", 1)).getByText("Never mind")).toBeDefined();
    expect(screen.getAllByRole("separator", { name: "New" })).toHaveLength(1);
  });

  it("says who is typing", async () => {
    open();
    await message("John Doe");
    live.say({
      type: "visitors",
      place: `chat:${channel.id}`,
      visitors: [{ id: "tab-2", person: john, typing: channel.id }],
    });
    expect(await screen.findByText("John Doe is typing…")).toBeDefined();
  });

  it("opens far back at the message of a link", async () => {
    const old = Array.from({ length: 120 }, (_, index) =>
      fakeMessage(channel, john, `Note ${String(index)}`, { createdAt: at(5000 - index) }),
    );
    api.chatMessages = [...old, mine, hello];
    const target = old[10]?.id ?? "";
    open(`?message=${target}`);
    expect(await screen.findByText("Note 10", undefined, slow)).toBeDefined();
    expect(screen.queryByText("I did yesterday")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Latest messages" }));
    expect(await screen.findByText("I did yesterday")).toBeDefined();
  });
});
