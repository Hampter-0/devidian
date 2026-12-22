import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeMember } from "../../testing/fake-members.js";
import { fakeProject } from "../../testing/fake-projects.js";

const owner = { ...fakeMember("Jane Doe", "owner"), id: testUser.id };
const hampter = fakeMember("Hampter", "member");

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function openNewProject() {
  fireEvent.click(await screen.findByRole("button", { name: "New project" }, slow));
  return screen.findByRole("dialog");
}

describe("creating a project", () => {
  it("suggests a key, creates a private project and opens its board", async () => {
    const api = installFakeApi({ members: [owner, hampter] });
    const router = renderApp("/");

    const dialog = await openNewProject();
    fireEvent.change(within(dialog).getByLabelText("Project name"), {
      target: { value: "Mobile app" },
    });
    expect(within(dialog).getByLabelText<HTMLInputElement>("Key").value).toBe("MA");
    fireEvent.click(within(dialog).getByRole("button", { name: "Create project" }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/projects/MA/board");
    });
    const sidebar = screen.getByRole("navigation", { name: "Projects" });
    expect(await within(sidebar).findByText("Mobile app", undefined, slow)).toBeDefined();
    expect(within(sidebar).getByLabelText("Private")).toBeDefined();
    expect(api.projects[0]).toMatchObject({ memberIds: [owner.id], color: "#7c5cff" });
  });

  it("uses a custom hex colour and shares with the people picked", async () => {
    const api = installFakeApi({ members: [owner, hampter] });
    renderApp("/");

    const dialog = await openNewProject();
    fireEvent.change(within(dialog).getByLabelText("Project name"), {
      target: { value: "Devidian" },
    });
    fireEvent.click(within(dialog).getByRole("checkbox", { name: /Hampter/ }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Custom colour" }));
    fireEvent.change(await screen.findByLabelText("Hex colour"), { target: { value: "12ab34" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Create project" }));

    await waitFor(() => {
      const request = api.requests.find((r) => r.url === "/api/projects" && r.method === "POST");
      expect(request?.body).toEqual({
        name: "Devidian",
        key: "DEV",
        color: "#12ab34",
        memberIds: [hampter.id],
        teamIds: [],
      });
    });
  });

  it("explains when the key is already used", async () => {
    installFakeApi({ members: [owner], projects: [fakeProject("Devidian", "DEV")] });
    renderApp("/");

    const dialog = await openNewProject();
    fireEvent.change(within(dialog).getByLabelText("Project name"), {
      target: { value: "Devtools" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Create project" }));

    expect(await within(dialog).findByText("Another project already uses this key.")).toBeDefined();
  });
});

describe("project page", () => {
  it("archives a project so it leaves the sidebar", async () => {
    const project = fakeProject("Devidian", "DEV", {
      memberIds: [owner.id],
      createdById: owner.id,
    });
    const api = installFakeApi({ members: [owner], projects: [project] });
    renderApp("/projects/DEV/settings");

    fireEvent.click(await screen.findByRole("button", { name: "Archive project" }, slow));

    expect(await screen.findByRole("button", { name: "Restore" })).toBeDefined();
    expect(api.projects[0]?.archived).toBe(true);
    const sidebar = screen.getByRole("navigation", { name: "Projects" });
    expect(within(sidebar).queryByText("Devidian")).toBeNull();
  });

  it("shows not found for a project you can't see", async () => {
    installFakeApi({ members: [owner] });
    renderApp("/projects/SECRET/board");

    expect(await screen.findByText(/not found/i, undefined, slow)).toBeDefined();
  });

  it("lists archived projects and restores one", async () => {
    const project = fakeProject("Old app", "OLD", { memberIds: [owner.id], archived: true });
    const api = installFakeApi({ members: [owner], projects: [project] });
    renderApp("/");

    fireEvent.click(await screen.findByRole("link", { name: "Archived projects" }, slow));
    const list = await screen.findByRole("list", { name: "Archived projects" });
    fireEvent.click(within(list).getByRole("button", { name: "Restore" }));

    await waitFor(() => {
      expect(api.projects[0]?.archived).toBe(false);
    });
    const sidebar = screen.getByRole("navigation", { name: "Projects" });
    expect(await within(sidebar).findByText("Old app")).toBeDefined();
  });
});
