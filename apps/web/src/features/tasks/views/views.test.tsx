import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../../testing/fake-api.js";
import { fakeProject } from "../../../testing/fake-projects.js";
import { fakeTask } from "../../../testing/fake-tasks.js";
import { fakeView } from "../../../testing/fake-views.js";

const me = { id: testUser.id, name: testUser.name, image: null };

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

function setUp(views = [fakeView("Urgent", { settings: { priorities: ["urgent"] } })]) {
  const projects = [
    fakeProject("Devidian", "DEV", { memberIds: [me.id] }),
    fakeProject("Hampter cage", "CAGE", { memberIds: [me.id] }),
  ];
  const tasks = [
    { ...fakeTask("DEV", 1, "Write the guide"), assignees: [me] },
    { ...fakeTask("CAGE", 1, "Buy hay"), priority: "urgent" as const },
  ];
  return installFakeApi({ projects, tasks, views });
}

const task = (title: string) => screen.findByDisplayValue(title, undefined, slow);

async function pickLayout(name: string) {
  const layouts = await screen.findByRole("group", { name: "Layout" }, slow);
  fireEvent.click(within(layouts).getByRole("button", { name }));
}

describe("views", () => {
  it("show the tasks of every project, by project and with who they are for", async () => {
    setUp();
    const router = renderApp("/views");
    expect(await task("Write the guide")).toBeDefined();
    expect(await task("Buy hay")).toBeDefined();
    expect(router.state.location.pathname).toBe("/views/all");
    expect(screen.getByRole("button", { name: "Grouped: Project" })).toBeDefined();
    expect(screen.getByRole("list", { name: "Hampter cage tasks" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Add task" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Add section" })).toBeNull();

    fireEvent.pointerDown(screen.getByRole("button", { name: "Grouped: Project" }), {
      button: 0,
      ctrlKey: false,
    });
    expect(await screen.findByRole("menuitem", { name: "Assignee" })).toBeDefined();
    expect(screen.queryByRole("menuitem", { name: "Sections" })).toBeNull();
  });

  it("can be filtered on your own tasks and saved", async () => {
    const api = setUp([]);
    renderApp("/views");
    await task("Buy hay");
    fireEvent.click(screen.getByRole("button", { name: "Filter" }));
    fireEvent.click(await screen.findByRole("button", { name: "Just my tasks" }));
    await waitFor(() => {
      expect(screen.queryByDisplayValue("Buy hay")).toBeNull();
    });

    fireEvent.click(screen.getByRole("button", { name: "Save as new view", hidden: true }));
    const dialog = await screen.findByRole("dialog", { name: "Save as new view" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save view" }));
    expect(within(dialog).getByText("Give the view a name")).toBeDefined();
    fireEvent.change(within(dialog).getByLabelText("View name"), { target: { value: "Mine" } });
    fireEvent.click(within(dialog).getByLabelText("Share with everyone in the workspace"));
    fireEvent.click(within(dialog).getByRole("button", { name: "Save view" }));

    expect(await screen.findByRole("link", { name: "Mine Shared" }, slow)).toBeDefined();
    expect(api.views).toMatchObject([
      { name: "Mine", shared: true, layout: "list", settings: { mine: true, group: "project" } },
    ]);
    await task("Write the guide");
    expect(screen.queryByDisplayValue("Buy hay")).toBeNull();
  });

  it("open as they were saved and keep a change once you save it", async () => {
    const api = setUp();
    renderApp(`/views/${api.views[0]?.id ?? ""}`);
    await task("Buy hay");
    expect(screen.queryByDisplayValue("Write the guide")).toBeNull();
    expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();

    await pickLayout("Board");
    fireEvent.click(await screen.findByRole("button", { name: "Save changes" }, slow));
    await waitFor(() => {
      expect(api.views).toMatchObject([
        { layout: "board", settings: { priorities: ["urgent"], group: "project" } },
      ]);
    });
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();
    });

    await pickLayout("Calendar");
    fireEvent.click(await screen.findByRole("button", { name: "Reset" }, slow));
    await waitFor(() => {
      const board = screen.getByRole("button", { name: "Board" });
      expect(board.getAttribute("aria-pressed")).toBe("true");
    });
  });

  it("can be renamed and deleted by who may, and only copied by others", async () => {
    const theirs = fakeView("Theirs", { shared: true, canManage: false });
    const api = setUp([fakeView("Urgent"), theirs]);
    const router = renderApp(`/views/${api.views[0]?.id ?? ""}`);
    const menu = (name: string) =>
      screen.findByRole("button", { name: `Actions for ${name}` }, slow);
    fireEvent.pointerDown(await menu("Urgent"), { button: 0, ctrlKey: false });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Rename or share" }));
    const name = await screen.findByLabelText("View name");
    fireEvent.change(name, { target: { value: "Hot" } });
    fireEvent.click(screen.getByRole("button", { name: "Save view" }));
    expect(await screen.findByRole("link", { name: "Hot" }, slow)).toBeDefined();

    fireEvent.pointerDown(await menu("Hot"), { button: 0, ctrlKey: false });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Delete view" }));
    fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/views/all");
    });
    expect(api.views).toEqual([theirs]);

    fireEvent.click(await screen.findByRole("link", { name: "Theirs Shared" }, slow));
    await pickLayout("Board");
    await screen.findByRole("button", { name: "Reset" }, slow);
    expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Actions for Theirs" })).toBeNull();
  });
});
