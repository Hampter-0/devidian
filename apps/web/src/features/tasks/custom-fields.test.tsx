import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeField, fakeOption } from "../../testing/fake-fields.js";
import { fakeProject } from "../../testing/fake-projects.js";
import { fakeTask } from "../../testing/fake-tasks.js";

const project = fakeProject("Devidian", "DEV", { memberIds: [testUser.id] });
const design = fakeOption("Design");
const build = fakeOption("Build", "#ef4444");

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

function setUp(
  fields = [fakeField("DEV", "Stage", "single_select", { options: [design, build] })],
) {
  const [stage] = fields;
  return installFakeApi({
    projects: [project],
    fields,
    tasks: [
      { ...fakeTask("DEV", 1, "Pick a font"), fields: { [stage?.id ?? ""]: design.id } },
      fakeTask("DEV", 2, "Add a logo"),
    ],
  });
}

function pointer(element: HTMLElement) {
  fireEvent.pointerDown(element, { button: 0, ctrlKey: false });
}

describe("custom fields", () => {
  it("creates a single-select field with its options from the list header", async () => {
    const state = setUp([]);
    renderApp("/projects/DEV/list");
    await screen.findByDisplayValue("Pick a font", {}, slow);

    fireEvent.click(screen.getByRole("button", { name: "Add field" }));
    const dialog = await screen.findByRole("dialog", { name: "Add field" });
    fireEvent.change(within(dialog).getByLabelText(/Field title/), { target: { value: "Stage" } });
    fireEvent.change(within(dialog).getByRole("textbox", { name: "Option 1" }), {
      target: { value: "Design" },
    });
    fireEvent.change(within(dialog).getByRole("textbox", { name: "Option 2" }), {
      target: { value: "Build" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Create field" }));

    expect(await screen.findByRole("button", { name: "Stage column" })).toBeDefined();
    expect(state.fields[0]?.options.map((option) => option.name)).toEqual(["Design", "Build"]);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("asks for a name and an option before creating a field", async () => {
    const state = setUp([]);
    renderApp("/projects/DEV/list");
    await screen.findByDisplayValue("Pick a font", {}, slow);

    fireEvent.click(screen.getByRole("button", { name: "Add field" }));
    const dialog = await screen.findByRole("dialog", { name: "Add field" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Create field" }));
    expect(await within(dialog).findByText("Give the field a name")).toBeDefined();

    fireEvent.change(within(dialog).getByLabelText(/Field title/), { target: { value: "Stage" } });
    expect(await within(dialog).findByText("Add at least one option")).toBeDefined();
    expect(state.fields).toEqual([]);
  });

  it("sets an option on a task and shows it in the row and the panel", async () => {
    const state = setUp();
    renderApp("/projects/DEV/list");
    await screen.findByDisplayValue("Pick a font", {}, slow);

    pointer(screen.getByRole("button", { name: "Stage of DEV-2" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Build" }));

    await waitFor(() => {
      expect(state.tasks[1]?.fields[state.fields[0]?.id ?? ""]).toBe(build.id);
    });
    expect(within(screen.getByRole("button", { name: "Stage of DEV-2" })).getByText("Build"));
  });

  it("types a number and shows it in the field's format", async () => {
    const hours = fakeField("DEV", "Hours", "number", {
      config: {
        number: {
          format: "custom",
          decimals: 1,
          currency: "EUR",
          label: "h",
          labelPosition: "right",
        },
      },
    });
    const state = setUp([hours]);
    renderApp("/projects/DEV/list");
    await screen.findByDisplayValue("Pick a font", {}, slow);

    const cell = screen.getByRole("textbox", { name: "Hours of DEV-2" });
    fireEvent.focus(cell);
    fireEvent.change(cell, { target: { value: "2.5" } });
    fireEvent.blur(cell);

    await waitFor(() => {
      expect(state.tasks[1]?.fields[hours.id]).toBe(2.5);
    });
    expect((cell as HTMLInputElement).value).toBe("2.5 h");
  });

  it("filters on an option of a field", async () => {
    setUp();
    renderApp("/projects/DEV/list");
    await screen.findByDisplayValue("Pick a font", {}, slow);

    fireEvent.click(screen.getByRole("button", { name: "Filter" }));
    pointer(await screen.findByRole("button", { name: "Add filter" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Stage" }));
    fireEvent.click(await screen.findByRole("button", { name: "Stage filter" }));
    fireEvent.click(await screen.findByRole("button", { name: /Design/ }));

    await waitFor(() => {
      expect(screen.queryByDisplayValue("Add a logo")).toBeNull();
    });
    expect(screen.getByDisplayValue("Pick a font")).toBeDefined();
  });

  it("adds a field from the workspace library", async () => {
    const shared = fakeField("OPS", "Team", "text", {
      inLibrary: true,
      description: "Who does it",
    });
    setUp([shared]);
    renderApp("/projects/DEV/list");
    await screen.findByDisplayValue("Pick a font", {}, slow);

    fireEvent.click(screen.getByRole("button", { name: "Add field" }));
    const dialog = await screen.findByRole("dialog", { name: "Add field" });
    fireEvent.click(within(dialog).getByRole("tab", { name: "From library" }));
    fireEvent.click(await within(dialog).findByRole("button", { name: /Team/ }));

    expect(await screen.findByRole("button", { name: "Team column" })).toBeDefined();
  });

  it("edits a board card in place with its fields and an Add field button", async () => {
    setUp();
    renderApp("/projects/DEV/board");
    await screen.findByText("Pick a font", {}, slow);

    fireEvent.click(screen.getByRole("button", { name: "Edit DEV-1" }));
    const name = await screen.findByRole("textbox", { name: "Name of DEV-1" });
    expect(screen.getByRole("button", { name: "Stage of DEV-1" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Add field" })).toBeDefined();

    fireEvent.change(name, { target: { value: "Pick two fonts" } });
    fireEvent.keyDown(name, { key: "Enter" });
    fireEvent.keyDown(name, { key: "Escape" });
    expect(await screen.findByRole("button", { name: "Open DEV-1" })).toBeDefined();
    expect(screen.getByText("Pick two fonts")).toBeDefined();
  });
});
