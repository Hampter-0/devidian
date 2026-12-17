import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeLabel } from "../../testing/fake-labels.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeTask } from "../../testing/fake-tasks.js";

const project = fakeProject("Devidian", "DEV", { memberIds: [testUser.id] });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function setUp() {
  const fix = fakeLabel("DEV", "fix", "#ef4444");
  const feature = fakeLabel("DEV", "feature");
  const guide = fakeTask("DEV", 1, "Write the setup guide");
  const logo = { ...fakeTask("DEV", 2, "Add a logo"), labels: [feature] };
  return installFakeApi({ projects: [project], tasks: [guide, logo], labels: [feature, fix] });
}

async function openPanel() {
  renderApp("/projects/DEV/list?task=1");
  return within(await screen.findByRole("complementary", { name: "DEV-1 details" }, slow));
}

describe("labels", () => {
  it("puts a label on a task from its panel", async () => {
    const api = setUp();
    const panel = await openPanel();

    fireEvent.click(panel.getByRole("button", { name: "Add labels to DEV-1" }));
    const menu = within(await screen.findByRole("dialog", { name: "Labels for DEV-1" }));
    fireEvent.click(menu.getByRole("button", { name: "fix" }));

    await waitFor(() => {
      expect(api.tasks[0]?.labels.map((label) => label.name)).toEqual(["fix"]);
    });
    expect(panel.getByRole("button", { name: "Labels for DEV-1: fix" })).toBeDefined();
  });

  it("puts several labels on a task, however quickly they are ticked", async () => {
    const api = setUp();
    const panel = await openPanel();

    fireEvent.click(panel.getByRole("button", { name: "Add labels to DEV-1" }));
    const menu = within(await screen.findByRole("dialog", { name: "Labels for DEV-1" }));
    fireEvent.click(menu.getByRole("button", { name: "fix" }));
    fireEvent.click(menu.getByRole("button", { name: "feature" }));

    await waitFor(() => {
      expect(api.tasks[0]?.labels.map((label) => label.name)).toEqual(["feature", "fix"]);
    });
  });

  it("makes a new label from what you type and puts it on the task", async () => {
    const api = setUp();
    const panel = await openPanel();

    fireEvent.click(panel.getByRole("button", { name: "Add labels to DEV-1" }));
    const input = await screen.findByRole("textbox", { name: "Find or add a label" });
    fireEvent.change(input, { target: { value: "docs" } });
    fireEvent.click(screen.getByRole("button", { name: "Create “docs”" }));

    await waitFor(() => {
      expect(api.tasks[0]?.labels.map((label) => label.name)).toEqual(["docs"]);
    });
    expect(api.labels.map((label) => label.name)).toContain("docs");
  });

  it("renames a label on every task that has it", async () => {
    setUp();
    renderApp("/projects/DEV/list");

    const trigger = await screen.findByRole("button", { name: "Labels for DEV-2: feature" }, slow);
    fireEvent.click(trigger);
    fireEvent.click(await screen.findByRole("button", { name: "Edit label feature" }));
    const name = screen.getByRole("textbox", { name: "Label name" });
    fireEvent.change(name, { target: { value: "enhancement" } });
    fireEvent.keyDown(name, { key: "Enter" });

    expect(
      await screen.findByRole("button", { name: "Labels for DEV-2: enhancement" }),
    ).toBeDefined();
  });

  it("shows only the tasks with a picked label", async () => {
    setUp();
    renderApp("/projects/DEV/list");
    await screen.findByDisplayValue("Write the setup guide", {}, slow);

    fireEvent.click(screen.getByRole("button", { name: "Filter" }));
    fireEvent.pointerDown(await screen.findByRole("button", { name: "Add filter" }), {
      button: 0,
      ctrlKey: false,
    });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Labels" }));
    fireEvent.click(await screen.findByRole("button", { name: "Labels filter" }));
    fireEvent.click(await screen.findByRole("button", { name: "feature" }));

    await waitFor(() => {
      expect(screen.queryByDisplayValue("Write the setup guide")).toBeNull();
    });
    expect(screen.getByDisplayValue("Add a logo")).toBeDefined();
  });
});
