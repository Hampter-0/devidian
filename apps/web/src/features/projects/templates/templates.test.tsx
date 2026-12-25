import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../../testing/fake-api.js";
import { fakeProject } from "../../../testing/fake-projects.js";
import { fakeTemplate } from "../../../testing/fake-templates.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

type Api = ReturnType<typeof installFakeApi>;

function sent(api: Api, method: string, url: string) {
  return api.requests.find((request) => request.method === method && request.url === url)?.body;
}

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

async function openSaving() {
  renderApp("/projects/DEV/settings");
  fireEvent.click(await screen.findByRole("button", { name: "Save as template" }, slow));
  return screen.findByRole("dialog", { name: "Save as template" });
}

async function openTemplates() {
  const router = renderApp("/settings/templates");
  await screen.findByRole("list", { name: "Templates" }, slow);
  return router;
}

describe("saving a project as a template", () => {
  it("takes along what is picked", async () => {
    const api = installFakeApi({ projects: [fakeProject("Devidian", "DEV")] });
    const dialog = await openSaving();
    type("Template name", "Website");
    fireEvent.click(within(dialog).getByRole("checkbox", { name: /Everyone/ }));
    fireEvent.click(within(dialog).getByRole("checkbox", { name: "Vault" }));
    fireEvent.click(within(dialog).getByRole("checkbox", { name: "Tasks" }));
    expect(within(dialog).getByRole<HTMLInputElement>("checkbox", { name: "Dates" })).toMatchObject(
      { disabled: true, checked: false },
    );
    fireEvent.click(within(dialog).getByRole("button", { name: "Save template" }));
    expect(await screen.findByText("Template saved")).toBeDefined();
    expect(sent(api, "POST", "/api/project-templates")).toEqual({
      name: "Website",
      description: "",
      shared: true,
      projectKey: "DEV",
      parts: ["sections", "labels", "fields", "meetings"],
    });
  });

  it("asks for a name and at least one part", async () => {
    installFakeApi({ projects: [fakeProject("Devidian", "DEV")] });
    const dialog = await openSaving();
    type("Template name", "");
    fireEvent.click(within(dialog).getByRole("button", { name: "Save template" }));
    expect(screen.getByText("Give the template a name")).toBeDefined();
    for (const name of [
      "Sections",
      "Labels",
      "Custom fields",
      "Tasks",
      "Vault",
      "Recurring meetings",
    ]) {
      fireEvent.click(within(dialog).getByRole("checkbox", { name }));
    }
    fireEvent.click(within(dialog).getByRole("button", { name: "Save template" }));
    expect(screen.getByText("Pick at least one part.")).toBeDefined();
  });

  it("can replace one that is there, but not someone else's", async () => {
    const mine = fakeTemplate("Mine");
    const api = installFakeApi({
      projects: [fakeProject("Devidian", "DEV")],
      templates: [mine, fakeTemplate("Theirs", { canManage: false })],
    });
    const dialog = await openSaving();
    const target = await within(dialog).findByLabelText("Save to");
    expect(within(target).queryByText(/Theirs/)).toBeNull();
    fireEvent.change(target, { target: { value: mine.id } });
    expect(within(dialog).queryByLabelText("Template name")).toBeNull();
    fireEvent.click(within(dialog).getByRole("button", { name: "Save template" }));
    await waitFor(() => {
      expect(sent(api, "PUT", `/api/project-templates/${mine.id}/content`)).toEqual({
        projectKey: "DEV",
        parts: ["sections", "tasks"],
      });
    });
  });
});

describe("the templates", () => {
  it("starts a project with one, its start date and its variables", async () => {
    const template = fakeTemplate("Website", { variables: ["client", "phase"] });
    const api = installFakeApi({ templates: [template] });
    const router = await openTemplates();
    expect(screen.getByText("2 sections · 1 task")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Use Website" }));
    await screen.findByLabelText("client");
    type("Project name", "Hampter cage");
    type("client", " Hampter ");
    fireEvent.click(screen.getByRole("button", { name: /^Start date/ }));
    const panel = await screen.findByRole("dialog", { name: "Pick start date" });
    fireEvent.click(within(panel).getByRole("button", { name: /\b15\b/ }));
    fireEvent.click(screen.getByRole("button", { name: "Create project" }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/projects/HC/board");
    });
    expect(sent(api, "POST", "/api/projects")).toMatchObject({
      name: "Hampter cage",
      color: "#22c55e",
      template: {
        id: template.id,
        startDate: expect.stringMatching(/-15$/) as string,
        values: { client: "Hampter" },
      },
    });
  });

  it("starts empty when nothing is picked", async () => {
    const api = installFakeApi({ templates: [fakeTemplate("Website")] });
    renderApp("/");
    fireEvent.click(await screen.findByRole("button", { name: "New project" }, slow));
    expect(await screen.findByLabelText("Start with")).toMatchObject({ value: "" });
    expect(screen.queryByRole("button", { name: /^Start date/ })).toBeNull();
    type("Project name", "Cage");
    fireEvent.click(screen.getByRole("button", { name: "Create project" }));
    await waitFor(() => {
      expect(api.projects).toHaveLength(1);
    });
    expect(sent(api, "POST", "/api/projects")).not.toHaveProperty("template");
  });

  it("changes and deletes one", async () => {
    const api = installFakeApi({ templates: [fakeTemplate("Website")] });
    await openTemplates();
    const menu = () =>
      fireEvent.pointerDown(screen.getByRole("button", { name: /^Actions for/ }), {
        button: 0,
        ctrlKey: false,
      });
    menu();
    fireEvent.click(await screen.findByRole("menuitem", { name: "Edit" }));
    await screen.findByRole("dialog", { name: "Edit template" });
    type("Template name", "Site");
    fireEvent.click(screen.getByRole("checkbox", { name: /Everyone/ }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Site")).toBeDefined();
    expect(api.templates[0]).toMatchObject({ name: "Site", shared: true });

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    menu();
    fireEvent.click(await screen.findByRole("menuitem", { name: "Delete template" }));
    fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
    expect(await screen.findByText("No templates yet")).toBeDefined();
  });

  it("offers no actions for someone else's", async () => {
    installFakeApi({ templates: [fakeTemplate("Theirs", { canManage: false, shared: true })] });
    await openTemplates();
    expect(screen.getByText("Everyone")).toBeDefined();
    expect(screen.queryByRole("button", { name: /^Actions for/ })).toBeNull();
  });
});
