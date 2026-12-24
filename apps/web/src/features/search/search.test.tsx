import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeTask } from "../../testing/fake-tasks.js";
import { fakeNote } from "../../testing/fake-vault.js";

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function setUp(role: "owner" | "guest" = "owner") {
  return installFakeApi({
    role,
    projects: [
      fakeProject("Hampter cage", "CAGE"),
      fakeProject("Old cage", "OLD", { archived: true }),
    ],
    tasks: [
      fakeTask("CAGE", 1, "Clean the cage"),
      fakeTask("CAGE", 2, "Buy hay"),
      ...[3, 4, 5, 6, 7].map((number) => fakeTask("CAGE", number, `Wheel ${String(number)}`)),
    ],
    notes: [fakeNote("Food", "Hay and seeds")],
    attachments: [
      {
        id: "00000000-0000-4000-8000-0000000000aa",
        name: "cage.zip",
        size: 2048,
        place: "task",
        storyId: null,
        author: null,
        createdAt: new Date().toISOString(),
      },
    ],
  });
}

const pressKeys = () => fireEvent.keyDown(document.body, { key: "k", ctrlKey: true });
const box = () => screen.getByRole("combobox", { name: "Search" });
const press = (key: string, more = {}) => fireEvent.keyDown(box(), { key, ...more });
const options = () => screen.getAllByRole("option").map(({ textContent }) => textContent);
const activeOption = () => screen.getByRole("option", { selected: true }).textContent;

async function open(path = "/") {
  const router = renderApp(path);
  await screen.findByRole("navigation", { name: "Main" }, slow);
  pressKeys();
  await screen.findByRole("dialog", { name: "Search" });
  return router;
}

function type(text: string) {
  fireEvent.change(box(), { target: { value: text } });
}

describe("the search window", () => {
  it("opens and closes with the keys and the button", async () => {
    setUp();
    await open();
    pressKeys();
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Search" })).toBeNull();
    });
    fireEvent.click(screen.getAllByRole("button", { name: "Search" })[0] ?? document.body);
    expect(await screen.findByRole("dialog", { name: "Search" })).toBeDefined();
  });

  it("finds projects, tasks, notes and files", async () => {
    setUp();
    await open();
    type("cage");
    const tasks = await screen.findByRole("group", { name: "Tasks" });
    expect(within(tasks).getByRole("option").textContent).toContain("Clean the cageCAGE-1");
    const projects = within(screen.getByRole("group", { name: "Projects" }));
    expect(projects.getAllByRole("option").map((row) => row.textContent)).toEqual([
      "HHampter cageCAGE",
      "OOld cageArchived",
    ]);
    expect(screen.getByRole("group", { name: "Files" }).textContent).toContain("cage.zip");
    type("seeds");
    const notes = await screen.findByRole("group", { name: "Notes" });
    expect(notes.textContent).toContain("Hay and seeds");
    expect(notes.textContent).toContain("My vault");
  });

  it("opens what is picked with the keys, and remembers it", async () => {
    setUp();
    const router = await open();
    type("hay");
    await screen.findByRole("group", { name: "Tasks" });
    expect(activeOption()).toContain("Buy hay");
    press("ArrowDown");
    expect(activeOption()).toContain("Food");
    press("ArrowUp");
    press("Enter");
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/tasks/CAGE-2");
    });
    expect(screen.queryByRole("dialog", { name: "Search" })).toBeNull();
    pressKeys();
    const recent = await screen.findByRole("group", { name: "Recent" });
    expect(recent.textContent).toContain("Buy hay");
  });

  it("opens in a new tab with Ctrl", async () => {
    setUp();
    const openTab = vi.fn();
    vi.stubGlobal("open", openTab);
    await open();
    type("inbox");
    press("Enter", { ctrlKey: true });
    expect(openTab).toHaveBeenCalledWith("/inbox", "_blank", "noopener");
    expect(screen.getByRole("dialog", { name: "Search" })).toBeDefined();
  });

  it("shows a few of each, and more in their own tab", async () => {
    const api = setUp();
    api.tasks.push(fakeTask("CAGE", 8, "Wheel 8"));
    await open();
    type("wheel");
    fireEvent.click(await screen.findByRole("option", { name: "Show more tasks" }));
    expect(options()).toHaveLength(6);
    expect(screen.getByRole("button", { name: "Tasks", pressed: true })).toBeDefined();
  });

  it("opens a file right there", async () => {
    setUp();
    await open();
    type("cage.zip");
    fireEvent.click(await screen.findByRole("option", { name: /^cage\.zip/ }));
    expect(await screen.findByRole("dialog", { name: "cage.zip" })).toBeDefined();
  });

  it("goes to a page by its name", async () => {
    setUp();
    const router = await open();
    type("invite");
    fireEvent.click(screen.getByRole("option", { name: "Members" }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/settings/members");
    });
  });

  it("makes a note with what was typed, but not before it has looked", async () => {
    const api = setUp();
    await open();
    type("Winter food");
    expect(screen.queryByRole("option")).toBeNull();
    expect(await screen.findByText("Nothing found for “Winter food”")).toBeDefined();
    press("Enter");
    await waitFor(() => {
      expect(api.notes.map(({ title }) => title)).toContain("Winter food");
    });
  });

  it("starts a project", async () => {
    setUp();
    await open();
    type("new project");
    await screen.findByRole("option", { name: "New project" });
    expect(options()).toEqual(["New project", "New note “new project”"]);
    press("Enter");
    expect(await screen.findByRole("dialog", { name: "New project" })).toBeDefined();
  });

  it("only gives guests the pages", async () => {
    const api = setUp("guest");
    await open();
    type("inbox");
    expect(options()).toEqual(["Inbox"]);
    expect(screen.queryByRole("group", { name: "Search in" })).toBeNull();
    expect(api.requests.some(({ url }) => url.startsWith("/api/search"))).toBe(false);
  });

  it("tells when it doesn't work", async () => {
    setUp();
    await open();
    vi.stubGlobal("fetch", () => Promise.resolve(new Response(null, { status: 500 })));
    type("zzz");
    expect(await screen.findByText("Could not search. Try again.")).toBeDefined();
  });
});
