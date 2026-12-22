import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dragOverAt } from "../../testing/drag.js";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeLabel } from "../../testing/fake-labels.js";
import { PERSONAL_KEY } from "../../testing/fake-my-tasks.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeSection } from "../../testing/fake-sections.js";
import { fakeTask } from "../../testing/fake-tasks.js";

const me = { id: testUser.id, name: testUser.name, image: null };
const devidian = fakeProject("Devidian", "DEV", { memberIds: [testUser.id] });
const dataTransfer = { setData: () => undefined, setDragImage: () => undefined };

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function setUp() {
  const today = fakeSection(PERSONAL_KEY, "Do today", 1);
  const tasks = [
    { ...fakeTask("DEV", 1, "Write the setup guide"), assignees: [me] },
    fakeTask("DEV", 2, "Fix the login typo"),
    fakeTask(PERSONAL_KEY, 1, "Buy a new keyboard"),
    { ...fakeTask(PERSONAL_KEY, 2, "Call the plumber"), sectionId: today.id },
  ];
  const labels = [fakeLabel("DEV", "bug"), fakeLabel(PERSONAL_KEY, "errand")];
  const api = installFakeApi({ projects: [devidian], tasks, sections: [today], labels });
  return { api, today };
}

async function list(name: string) {
  return within(await screen.findByRole("list", { name }, slow));
}

describe("my tasks", () => {
  it("shows your own tasks and the ones assigned to you, with their project", async () => {
    setUp();
    renderApp("/my-tasks");

    const loose = await list("Recently assigned tasks");
    expect(loose.getByDisplayValue("Write the setup guide")).toBeDefined();
    expect(loose.getByDisplayValue("Buy a new keyboard")).toBeDefined();
    const project = loose.getByRole("button", { name: "Projects of Write the setup guide" });
    expect(project.textContent).toContain("Devidian");
    expect(loose.getByText("Only me")).toBeDefined();
    expect(screen.queryByDisplayValue("Fix the login typo")).toBeNull();
    expect(screen.getByRole("list", { name: "Do today tasks" })).toBeDefined();
    expect(screen.queryByRole("heading", { name: "Devidian" })).toBeNull();
  });

  it("adds a task of your own, outside any project", async () => {
    const { api } = setUp();
    renderApp("/my-tasks");

    const [add] = await screen.findAllByRole("button", { name: "Add task" }, slow);
    if (!add) {
      throw new Error("No Add task button");
    }
    fireEvent.click(add);
    const input = screen.getByLabelText("New task name");
    fireEvent.change(input, { target: { value: "Water the plants" } });
    fireEvent.keyDown(input, { key: "Enter" });

    await waitFor(() => {
      expect(api.tasks.at(-1)).toMatchObject({
        projectKey: PERSONAL_KEY,
        title: "Water the plants",
      });
    });
  });

  it("opens the panel on My tasks and uses the project's labels", async () => {
    const { api } = setUp();
    renderApp("/my-tasks");

    fireEvent.click(await screen.findByRole("button", { name: "Open DEV-1" }, slow));
    const panel = within(await screen.findByRole("complementary", { name: "DEV-1 details" }, slow));
    expect(screen.getByRole("list", { name: "Do today tasks" })).toBeDefined();
    fireEvent.click(panel.getByRole("button", { name: "Add labels to DEV-1" }));
    const menu = within(await screen.findByRole("dialog", { name: "Labels for DEV-1" }));
    expect(menu.queryByRole("button", { name: "errand" })).toBeNull();
    fireEvent.click(menu.getByRole("button", { name: "bug" }));

    await waitFor(() => {
      expect(api.tasks[0]?.labels.map((label) => label.name)).toEqual(["bug"]);
    });
  });

  it("drags a task from a project into your own section without moving it there", async () => {
    const { api, today } = setUp();
    renderApp("/my-tasks");

    const row = (await list("Recently assigned tasks")).getAllByRole("listitem")[0];
    const grip = row?.querySelector("[draggable=true]");
    const target = (await list("Do today tasks")).getAllByRole("listitem")[0];
    if (!grip || !target) {
      throw new Error("No grip");
    }
    fireEvent.dragStart(grip, { dataTransfer });
    dragOverAt(target, dataTransfer, "top");
    fireEvent.drop(target, { dataTransfer });

    expect(
      await (await list("Do today tasks")).findByDisplayValue("Write the setup guide"),
    ).toBeDefined();
    await waitFor(() => {
      expect(api.tasks[0]?.sectionId).toBe(today.id);
    });
  });
});
