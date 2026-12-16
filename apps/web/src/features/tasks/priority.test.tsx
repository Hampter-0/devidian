import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeTask } from "../../testing/fake-tasks.js";

const project = fakeProject("Devidian", "DEV", { memberIds: [testUser.id] });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function setUp() {
  const tasks = [fakeTask("DEV", 1, "Write the setup guide"), fakeTask("DEV", 2, "Add a logo")];
  return installFakeApi({ projects: [project], tasks });
}

async function choose(trigger: HTMLElement, option: string) {
  fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false });
  fireEvent.click(await screen.findByRole("menuitem", { name: option }));
}

describe("priority and estimate", () => {
  it("sets the priority from the list", async () => {
    const api = setUp();
    renderApp("/projects/DEV/list");

    const trigger = await screen.findByRole(
      "button",
      { name: "Priority for DEV-1: No priority" },
      slow,
    );
    await choose(trigger, "High");

    expect(await screen.findByRole("button", { name: "Priority for DEV-1: High" })).toBeDefined();
    await waitFor(() => {
      expect(api.tasks[0]?.priority).toBe("high");
    });
  });

  it("sets and clears the estimate in the task panel", async () => {
    const api = setUp();
    renderApp("/projects/DEV/list?task=1");

    const panel = within(await screen.findByRole("complementary", { name: "DEV-1 details" }, slow));
    await choose(panel.getByRole("button", { name: "Estimate for DEV-1: none" }), "5 points");
    await waitFor(() => {
      expect(api.tasks[0]?.estimate).toBe(5);
    });

    await choose(
      panel.getByRole("button", { name: "Estimate for DEV-1: 5 points" }),
      "No estimate",
    );
    await waitFor(() => {
      expect(api.tasks[0]?.estimate).toBeNull();
    });
  });

  it("sets the priority of all picked tasks", async () => {
    const api = setUp();
    renderApp("/projects/DEV/list");

    for (const title of ["Write the setup guide", "Add a logo"]) {
      const row = (await screen.findByDisplayValue(title, {}, slow)).closest("li");
      if (!row) {
        throw new Error(`No row for ${title}`);
      }
      fireEvent.click(row, { ctrlKey: true });
    }
    const bar = within(screen.getByRole("toolbar", { name: "Selected tasks" }));
    await choose(bar.getByRole("button", { name: "Set priority" }), "Urgent");

    await waitFor(() => {
      expect(api.tasks.map((task) => task.priority)).toEqual(["urgent", "urgent"]);
    });
  });
});
