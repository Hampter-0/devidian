import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeMember } from "../../testing/fake-members.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeTask } from "../../testing/fake-tasks.js";

const jane = { ...fakeMember("Jane Doe", "owner"), id: testUser.id };
const john = fakeMember("John Doe", "member");
const memberIds = [jane.id, john.id];

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function setUp() {
  const api = installFakeApi({
    projects: [
      fakeProject("Devidian", "DEV", { memberIds }),
      fakeProject("Website", "WEB", { memberIds }),
    ],
    members: [jane, john],
    tasks: ["Buy hay", "Get hay", "Feed the hampter"].map((title, index) =>
      fakeTask("DEV", index + 1, title),
    ),
  });
  renderApp("/projects/DEV/list");
  for (const title of ["Buy hay", "Get hay"]) {
    const input = await screen.findByDisplayValue(title, {}, slow);
    fireEvent.click(input.closest("li") ?? input, { ctrlKey: true });
  }
  return api;
}

async function choose(...names: string[]) {
  const bar = within(screen.getByRole("toolbar", { name: "Selected tasks" }));
  const more = bar.getByRole("button", { name: "More actions" });
  fireEvent.pointerDown(more, { button: 0, ctrlKey: false });
  for (const name of names) {
    const item = await screen.findByRole("menuitem", { name });
    fireEvent.keyDown(item, { key: "ArrowRight" });
    fireEvent.click(item);
  }
}

type Sent = ReturnType<typeof installFakeApi>["requests"];
const sent = (requests: Sent, method: string, part: string) =>
  requests.filter((one) => one.method === method && one.url.includes(part));

describe("more actions for selected tasks", () => {
  it("gives them all an estimate or another type", async () => {
    const api = await setUp();
    await choose("Set estimate", "3 points");
    await waitFor(() => {
      expect(api.tasks.map(({ estimate }) => estimate)).toEqual([3, 3, null]);
    });
    await choose("Convert to", "Milestone");
    await waitFor(() => {
      expect(api.tasks.map(({ type }) => type)).toEqual(["milestone", "milestone", "task"]);
    });
  });

  it("adds a collaborator to all of them", async () => {
    const api = await setUp();
    await choose("Add collaborator", "John Doe");
    await waitFor(() => {
      expect(sent(api.requests, "PUT", `/collaborators/${john.id}`)).toHaveLength(2);
    });
  });

  it("moves them to another project", async () => {
    const api = await setUp();
    await choose("Move to project", "Website");
    await waitFor(() => {
      expect(sent(api.requests, "PUT", "/projects/WEB")).toHaveLength(2);
      expect(sent(api.requests, "DELETE", "/projects/DEV")).toHaveLength(2);
    });
    expect(screen.queryByRole("toolbar", { name: "Selected tasks" })).toBeNull();
  });

  it("makes each wait for the one above, and merges duplicates", async () => {
    const api = await setUp();
    const [buy, get] = api.tasks;
    await choose("Make each wait for the one above");
    await waitFor(() => {
      expect(sent(api.requests, "POST", `/tasks/${get?.id ?? ""}/dependencies`)).toMatchObject([
        { body: { otherId: buy?.id, kind: "blockedBy" } },
      ]);
    });
    await choose("Merge duplicates into", "Buy hay");
    await waitFor(() => {
      expect(sent(api.requests, "POST", "/merge")).toMatchObject([
        { url: `/api/tasks/${get?.id ?? ""}/merge` },
      ]);
    });
  });
});
