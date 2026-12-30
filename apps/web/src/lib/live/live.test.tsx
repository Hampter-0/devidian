import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { installFakeLive } from "../../testing/fake-live.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeStickyBoard, fakeStickyNote } from "../../testing/fake-stickies.js";
import { fakeTask } from "../../testing/fake-tasks.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const me = { id: testUser.id, name: testUser.name, image: null };
const john = { id: "0190b6a0-0000-7000-8000-00000000000a", name: "John Doe", image: null };

function setUp() {
  const live = installFakeLive();
  const api = installFakeApi({
    projects: [fakeProject("Devidian", "DEV", { memberIds: [testUser.id] })],
    tasks: [fakeTask("DEV", 1, "Buy hay")],
  });
  return { live, api };
}

const changed = (place: string, taskIds: string[] = []) => ({
  type: "changed" as const,
  place,
  taskIds,
});

it("shows what someone else added, and takes away what they deleted", async () => {
  const { live, api } = setUp();
  renderApp("/projects/DEV/list");
  await screen.findByText("DEV-1", {}, slow);
  live.say({ type: "ready", id: "mine" });
  await waitFor(() => {
    expect(live.watched()).toContain("project:DEV");
  });

  api.tasks.push(fakeTask("DEV", 2, "Clean the cage"));
  live.say(changed("project:DEV"));
  expect(await screen.findByText("DEV-2", {}, slow)).toBeDefined();
  api.tasks.shift();
  live.say(changed("project:DEV"));
  await waitFor(() => {
    expect(screen.queryByText("DEV-1")).toBeNull();
  });
});

it("follows a new name in the open task, but not over what you are typing", async () => {
  const { live, api } = setUp();
  renderApp("/projects/DEV/list?task=1");
  const panel = await screen.findByRole("complementary", { name: "DEV-1 details" }, slow);
  const title = () => within(panel).getByLabelText<HTMLInputElement>("Task name");
  live.say({ type: "ready", id: "mine" });

  const [task] = api.tasks;
  Object.assign(task ?? {}, { title: "Buy more hay" });
  live.say(changed("project:DEV"));
  await waitFor(() => {
    expect(title().value).toBe("Buy more hay");
  }, slow);

  fireEvent.change(title(), { target: { value: "Buy straw" } });
  Object.assign(task ?? {}, { title: "Buy seeds" });
  live.say(changed("project:DEV"));
  expect(await screen.findByDisplayValue("Buy seeds", {}, slow)).toBeDefined();
  expect(title().value).toBe("Buy straw");
});

it("shows who else has the project open, once each and without you", async () => {
  const { live } = setUp();
  renderApp("/projects/DEV/list");
  await screen.findByText("DEV-1", {}, slow);
  live.say({ type: "ready", id: "mine" });
  const visitors = [
    { id: "mine", person: me },
    { id: "phone", person: me },
    { id: "one", person: john },
    { id: "two", person: john },
  ];
  live.say({ type: "visitors", place: "project:DEV", visitors });
  const here = await screen.findByRole("list", { name: "Also here" });
  expect(within(here).getAllByRole("listitem")).toHaveLength(1);
  expect(within(here).getByTitle("John Doe")).toBeDefined();

  live.drop();
  expect(screen.queryByRole("list", { name: "Also here" })).toBeNull();
});

it("loads what it missed once the line is back, and says which page saves", async () => {
  const { live, api } = setUp();
  renderApp("/projects/DEV/list");
  await screen.findByText("DEV-1", {}, slow);
  live.say({ type: "ready", id: "mine" });
  const fetched = vi.spyOn(globalThis, "fetch");
  fireEvent.click(screen.getByRole("button", { name: "Mark DEV-1 complete" }));
  await waitFor(() => {
    const saved = fetched.mock.calls.find(([, init]) => init?.method === "PATCH");
    expect(saved?.[1]?.headers).toMatchObject({ "x-live-id": "mine" });
  });

  live.drop();
  api.tasks.push(fakeTask("DEV", 2, "Clean the cage"));
  await waitFor(() => {
    expect(live.sockets).toHaveLength(2);
  }, slow);
  live.say({ type: "ready", id: "again" });
  expect(await screen.findByText("DEV-2", {}, slow)).toBeDefined();
});

it("shows which assistant is working, and points at the task it is busy with", async () => {
  const { live, api } = setUp();
  renderApp("/projects/DEV/list");
  const task = (await screen.findByText("DEV-1", {}, slow)).closest("[data-task]");
  live.say({ type: "ready", id: "mine" });
  // Nothing has a place here, so everything is under the pointer.
  document.elementsFromPoint = () => [task].filter((one) => one !== null);
  const at = { task: api.tasks[0]?.id, x: 0.3, y: 0.5 };
  const assistant = { name: "Cursor", logo: "cursor" };
  const working = { id: "assistant:1", person: me, assistant, at };
  live.say({ type: "visitors", place: "project:DEV", visitors: [working] });

  const label = `Follow Cursor, working for ${me.name}`;
  expect(await screen.findByRole("button", { name: label })).toBeDefined();
  expect(await screen.findByText(`Cursor - ${me.name}`)).toBeDefined();
  live.say({ type: "visitors", place: "project:DEV", visitors: [] });
  expect(screen.queryByText(`Cursor - ${me.name}`)).toBeNull();
});

it("tells the others where you point, also between tasks, until you leave them", async () => {
  const { live, api } = setUp();
  renderApp("/projects/DEV/list");
  const name = await screen.findByText("DEV-1", {}, slow);
  live.say({ type: "ready", id: "mine" });
  const box = { left: 100, top: 40, right: 300, bottom: 80, width: 200, height: 40 } as DOMRect;
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(box);
  const pointed = () => live.sent.filter((message) => message.type === "pointer").at(-1)?.pointer;
  const pointAt = (element: Element | null, clientY: number) => {
    document.elementsFromPoint = () => [element].filter((one) => one !== null);
    fireEvent.pointerMove(document.body, { pointerType: "mouse", clientX: 150, clientY });
  };
  const at = { task: api.tasks[0]?.id, copy: 0, x: 0.25 };
  pointAt(name, 60);
  await waitFor(() => {
    expect(pointed()).toMatchObject({ ...at, y: 0.5 });
  });
  pointAt(name.closest("[data-task]")?.parentElement ?? null, 100);
  await waitFor(() => {
    expect(pointed()).toMatchObject({ ...at, y: 1.5 });
  });
  pointAt(document.body, 100);
  await waitFor(() => {
    expect(pointed()).toBeNull();
  });
  vi.restoreAllMocks();
});

it("shows on which part of an opened task someone is", async () => {
  const { live, api } = setUp();
  renderApp("/projects/DEV/list?task=1");
  const panel = await screen.findByRole("complementary", { name: "DEV-1 details" }, slow);
  live.say({ type: "ready", id: "mine" });
  const box = { left: 100, top: 40, right: 300, bottom: 80, width: 200, height: 40 } as DOMRect;
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(box);
  const priority = panel.querySelector('[data-part="priority"]');
  document.elementsFromPoint = () => [priority].filter((one) => one !== null);
  fireEvent.pointerMove(document.body, { pointerType: "mouse", clientX: 150, clientY: 60 });
  const at = { task: api.tasks[0]?.id, part: "priority", x: 0.25, y: 0.5 };
  await waitFor(() => {
    const pointers = live.sent.filter((message) => message.type === "pointer");
    expect(pointers.at(-1)?.pointer).toEqual(at);
  });
  live.say({
    type: "visitors",
    place: "project:DEV",
    visitors: [{ id: "john", person: john, at }],
  });
  const mark = (await screen.findByText(john.name)).closest<HTMLElement>(".fixed");
  await waitFor(() => {
    expect(mark?.style.opacity).toBe("1");
  });
  expect(mark?.style.transform).toBe("translate(150px, 60px)");
  vi.restoreAllMocks();
});

it("goes along with an assistant to a sticky board", async () => {
  const live = installFakeLive();
  const note = fakeStickyNote("Hay");
  const board = fakeStickyBoard("Ideas", { notes: [note] });
  installFakeApi({
    projects: [fakeProject("Devidian", "DEV", { memberIds: [testUser.id] })],
    stickyBoards: [board],
  });
  renderApp("/projects/DEV/list");
  await screen.findByRole("link", { name: "Sticky notes" }, slow);
  live.say({ type: "ready", id: "mine" });
  const assistant = { name: "Cursor", logo: "cursor" };
  const work = { board: board.id, sticky: note.id };
  const visitors = [{ id: "assistant:1", person: john, assistant, work }];
  live.say({ type: "visitors", place: "project:DEV", visitors });
  fireEvent.click(await screen.findByRole("button", { name: /^Follow Cursor/ }));
  expect(await screen.findByRole("article", { name: "Hay" }, slow)).toBeDefined();
});

it("goes along with an assistant after a click on it, until you do something yourself", async () => {
  const { live, api } = setUp();
  api.tasks.push(fakeTask("DEV", 2, "Clean the cage"));
  renderApp("/projects/DEV/list");
  await screen.findByText("DEV-1", {}, slow);
  live.say({ type: "ready", id: "mine" });
  const assistant = { name: "Cursor", logo: "cursor" };
  const on = (task: number) => {
    const visitors = [{ id: "assistant:1", person: john, assistant, work: { task } }];
    live.say({ type: "visitors", place: "project:DEV", visitors });
  };
  const details = (ref: string) =>
    screen.findByRole("complementary", { name: `${ref} details` }, slow);
  on(1);
  fireEvent.click(await screen.findByRole("button", { name: /^Follow Cursor/ }));
  expect(await details("DEV-1")).toBeDefined();
  on(2);
  expect(await details("DEV-2")).toBeDefined();
  fireEvent.pointerDown(document.body);
  on(1);
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(await details("DEV-2")).toBeDefined();
});
