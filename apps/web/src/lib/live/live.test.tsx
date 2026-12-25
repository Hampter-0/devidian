import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { installFakeLive } from "../../testing/fake-live.js";
import { fakeProject } from "../../testing/fake-projects.js";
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
