import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeMember } from "../../testing/fake-members.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeTask } from "../../testing/fake-tasks.js";
import { fakeNote } from "../../testing/fake-vault.js";
import { write } from "../../testing/rich-text.js";

const jane = { ...fakeMember("Jane Doe", "owner"), id: testUser.id };
const john = fakeMember("John Doe", "admin");
const jim = fakeMember("Jim Doe", "guest");
const project = fakeProject("Hampter cage", "DEV", { memberIds: [jane.id, john.id] });

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

function setUp() {
  const cage = fakeTask("DEV", 1, "Clean the cage");
  const wheel = {
    ...fakeTask("DEV", 2, "Oil the wheel"),
    assignees: [john],
    dueDate: "2020-01-02",
  };
  const own = fakeTask("ME", 3, "Oil my own door");
  const note = fakeNote("Oil types");
  const api = installFakeApi({
    projects: [project],
    members: [jane, john, jim],
    teams: [{ id: crypto.randomUUID(), name: "Carers", memberIds: [john.id] }],
    tasks: [cage, wheel, own],
    notes: [note, fakeNote("Food")],
  });
  return { api, cage, note };
}

async function openTask() {
  renderApp("/projects/DEV/list?task=1");
  return within(await screen.findByRole("complementary", { name: "DEV-1 details" }, slow));
}

const key = (box: HTMLElement, name: string) => {
  fireEvent.keyDown(box, { key: name });
};

describe("typing @", () => {
  it("lists people, tasks and notes, and links what you pick", async () => {
    const { api, cage, note } = setUp();
    const panel = await openTask();
    const box = panel.getByRole("textbox", { name: "Comment" });
    write(box, "First @oil");
    const task = await screen.findByRole("option", { name: /Oil the wheel/ });
    expect(task.textContent).toContain("DEV-2 - Hampter cage");
    expect(screen.queryByRole("option", { name: /my own door/ })).toBeNull();
    key(box, "Enter");
    expect(box.textContent).toBe("First DEV-2 ");
    write(box, "and @types");
    await screen.findByRole("option", { name: /Oil types/ });
    key(box, "Enter");
    fireEvent.click(panel.getByRole("button", { name: "Comment" }));
    const path = `/vault/shared/${api.vaultInfo.id}?note=${note.id}`;
    expect(api.stories[cage.id]?.[0]?.text).toBe(
      `First DEV-2 and [Oil types](${window.location.origin}${path})`,
    );
    expect(await panel.findByRole("link", { name: "DEV-2" })).toBeDefined();
    const link = await panel.findByRole("link", { name: "Oil types" });
    expect(link.getAttribute("target")).toBeNull();
  });

  it("doesn't search for the rest of a sentence after a name", async () => {
    const { api } = setUp();
    const panel = await openTask();
    const box = panel.getByRole("textbox", { name: "Comment" });
    write(box, "@oil");
    await screen.findByRole("option", { name: /Oil the wheel/ });
    const searches = () => api.requests.filter(({ url }) => url.startsWith("/api/search")).length;
    const before = searches();
    write(box, " @John Doe oil");
    await waitFor(() => {
      expect(screen.queryByRole("option")).toBeNull();
    });
    expect(searches()).toBe(before);
  });

  it("links a note in the same vault by its name", async () => {
    const { api, note } = setUp();
    renderApp(`/vault?note=${api.notes[1]?.id ?? ""}`);
    const box = await screen.findByRole("textbox", { name: "Note" }, slow);
    write(box, "See @oil ty");
    await screen.findByRole("option", { name: new RegExp(note.title) });
    key(box, "Enter");
    expect(box.textContent).toBe("See [[Oil types]] ");
  });
});

describe("a name in a text", () => {
  it("shows who it is, and opens a chat or the profile", async () => {
    const { api } = setUp();
    const panel = await openTask();
    write(panel.getByRole("textbox", { name: "Comment" }), "Ask @John Doe");
    fireEvent.click(panel.getByRole("button", { name: "Comment" }));
    const name = await panel.findByRole("link", { name: "@John Doe" });
    fireEvent.pointerOver(name, { pointerType: "mouse" });
    const card = within(await screen.findByRole("dialog", { name: "Profile" }));
    expect(card.getByText("Admin")).toBeDefined();
    expect(card.getByText("Carers")).toBeDefined();
    expect(card.getByRole("link", { name: "View profile" }).getAttribute("href")).toBe(
      `/people/${john.id}`,
    );
    fireEvent.click(card.getByRole("button", { name: "Message" }));
    await waitFor(() => {
      const sent = api.requests.find((r) => r.method === "POST" && r.url === "/api/chat/rooms");
      expect(sent?.body).toEqual({ userIds: [john.id] });
    });
  });

  it("shows it with a click while you write", async () => {
    setUp();
    const panel = await openTask();
    const box = panel.getByRole("textbox", { name: "Comment" });
    write(box, "Ask @John Doe now");
    const name = await waitFor(() => within(box).getByText("@John Doe"));
    fireEvent.click(name);
    expect(await screen.findByRole("dialog", { name: "Profile" })).toBeDefined();
  });
});

describe("a profile", () => {
  it("shows the teams and open tasks of someone", async () => {
    setUp();
    renderApp(`/people/${john.id}`);
    expect(await screen.findByRole("heading", { name: "John Doe" }, slow)).toBeDefined();
    expect(screen.getByText("Carers")).toBeDefined();
    const tasks = within(screen.getByRole("region", { name: "Open tasks" }));
    expect(tasks.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "/tasks/DEV-2",
    ]);
    expect(screen.getByRole("button", { name: "Message" })).toBeDefined();
  });

  it("has no chat with yourself or a guest", async () => {
    setUp();
    const router = renderApp(`/people/${jane.id}`);
    await screen.findByRole("heading", { name: "Jane Doe" }, slow);
    expect(screen.queryByRole("button", { name: "Message" })).toBeNull();
    await router.navigate({ to: "/people/$id", params: { id: jim.id } });
    await screen.findByRole("heading", { name: "Jim Doe" });
    expect(screen.queryByRole("button", { name: "Message" })).toBeNull();
  });

  it("isn't there for someone who left", async () => {
    setUp();
    renderApp(`/people/${crypto.randomUUID()}`);
    expect(await screen.findByText("This person isn't here", {}, slow)).toBeDefined();
  });
});
