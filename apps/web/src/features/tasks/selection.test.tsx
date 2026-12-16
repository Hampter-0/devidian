import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeMember } from "../../testing/fake-members.js";
import { dragOverAt } from "../../testing/drag.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeSection } from "../../testing/fake-sections.js";
import { fakeTask } from "../../testing/fake-tasks.js";

const jane = { ...fakeMember("Jane Doe", "owner"), id: testUser.id };
const john = fakeMember("John Doe", "member");
const project = fakeProject("Devidian", "DEV", { memberIds: [jane.id, john.id] });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function setUp() {
  const done = fakeSection("DEV", "Done", 1);
  const tasks = [
    fakeTask("DEV", 1, "Write the setup guide"),
    fakeTask("DEV", 2, "Add a logo"),
    fakeTask("DEV", 3, "Fix the login typo"),
    { ...fakeTask("DEV", 4, "Ship v0.2"), sectionId: done.id },
  ];
  const api = installFakeApi({
    projects: [project],
    members: [jane, john],
    tasks,
    sections: [done],
  });
  return { api, done };
}

async function row(title: string) {
  const input = await screen.findByDisplayValue(title, {}, slow);
  const item = input.closest("li");
  if (!item) {
    throw new Error(`No row for ${title}`);
  }
  return item;
}

async function pick(...titles: string[]) {
  for (const title of titles) {
    fireEvent.click(await row(title), { ctrlKey: true });
  }
}

function bar() {
  return within(screen.getByRole("toolbar", { name: "Selected tasks" }));
}

const dataTransfer = { setData: () => undefined, setDragImage: () => undefined };

describe("selecting tasks", () => {
  it("picks tasks with Ctrl-click and lets go with Escape", async () => {
    setUp();
    renderApp("/projects/DEV/list");

    await pick("Write the setup guide", "Fix the login typo");
    expect(bar().getByText("2 tasks selected")).toBeDefined();
    expect((await row("Add a logo")).dataset.selected).toBe("false");

    fireEvent.click(await row("Fix the login typo"), { ctrlKey: true });
    expect(bar().getByText("1 task selected")).toBeDefined();

    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(screen.queryByRole("toolbar", { name: "Selected tasks" })).toBeNull();
  });

  it("completes and deletes the picked tasks", async () => {
    const { api } = setUp();
    renderApp("/projects/DEV/list");

    await pick("Write the setup guide", "Add a logo");
    fireEvent.click(bar().getByRole("button", { name: "Mark complete" }));
    await waitFor(() => {
      expect(api.tasks.filter((task) => task.completed)).toHaveLength(2);
    });

    fireEvent.click(await bar().findByRole("button", { name: "Mark incomplete" }));
    await waitFor(() => {
      expect(api.tasks.filter((task) => task.completed)).toHaveLength(0);
    });

    fireEvent.click(bar().getByRole("button", { name: "Delete tasks" }));
    await waitFor(() => {
      expect(api.tasks.map((task) => task.title)).toEqual(["Fix the login typo", "Ship v0.2"]);
    });
    expect(screen.queryByRole("toolbar", { name: "Selected tasks" })).toBeNull();
  });

  it("assigns someone to all picked tasks and takes them off again", async () => {
    const { api } = setUp();
    renderApp("/projects/DEV/list");

    await pick("Write the setup guide", "Add a logo");
    fireEvent.click(bar().getByRole("button", { name: "Assign" }));
    const list = within(
      await screen.findByRole("dialog", { name: "Assignees for the selected tasks" }),
    );
    fireEvent.click(list.getByRole("button", { name: "John Doe" }));
    await waitFor(() => {
      expect(api.tasks.slice(0, 2).map((task) => task.assignees.length)).toEqual([1, 1]);
    });

    expect(list.getByRole("button", { name: "John Doe" }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    fireEvent.click(list.getByRole("button", { name: "John Doe" }));
    await waitFor(() => {
      expect(api.tasks.slice(0, 2).map((task) => task.assignees.length)).toEqual([0, 0]);
    });
  });

  it("drags the picked tasks together, keeping their order", async () => {
    const { api, done } = setUp();
    renderApp("/projects/DEV/list");

    await pick("Fix the login typo", "Write the setup guide");
    const grip = (await row("Write the setup guide")).querySelector("[draggable=true]");
    const target = await row("Ship v0.2");
    if (!grip) {
      throw new Error("No drag handle");
    }
    fireEvent.dragStart(grip, { dataTransfer });
    dragOverAt(target, dataTransfer, "top");
    fireEvent.drop(target, { dataTransfer });

    await waitFor(() => {
      const moved = api.tasks.filter((task) => task.sectionId === done.id);
      const order = [...moved].sort((a, b) => a.position - b.position).map((task) => task.number);
      expect(order).toEqual([1, 3, 4]);
    });
  });
});
