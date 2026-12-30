import type { Role } from "@devidian/shared";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeMember } from "../../testing/fake-members.js";
import { fakeProject } from "../../testing/fake-projects.js";

const owner = { ...fakeMember("Jane Doe", "owner"), id: testUser.id };

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function openMenu(role: Role = "owner") {
  const projects = [fakeProject("Cage", "CAGE")];
  const api = installFakeApi({ members: [owner], projects, role });
  const router = renderApp("/");
  const sidebar = await screen.findByRole("navigation", { name: "Projects" }, slow);
  fireEvent.contextMenu(await within(sidebar).findByText("Cage", undefined, slow));
  const menu = await screen.findByRole("menu");
  const pick = (name: string) => {
    fireEvent.click(within(menu).getByRole("menuitem", { name }));
  };
  return { api, router, menu, pick };
}

describe("right-clicking a project", () => {
  it("pins it", async () => {
    const { api, pick } = await openMenu();
    pick("Pin");
    await waitFor(() => {
      expect(api.projects[0]?.pinned).toBe(true);
    });
  });

  it("archives it", async () => {
    const { api, pick } = await openMenu();
    pick("Archive");
    await waitFor(() => {
      expect(api.projects[0]?.archived).toBe(true);
    });
  });

  it("changes its name", async () => {
    const { api, pick } = await openMenu();
    pick("Name and colour");
    const dialog = within(await screen.findByRole("dialog"));
    fireEvent.change(dialog.getByLabelText("Project name"), { target: { value: "Big cage" } });
    fireEvent.click(dialog.getByRole("button", { name: "Save" }));
    await waitFor(() => {
      expect(api.projects[0]?.name).toBe("Big cage");
    });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  it("goes to its settings", async () => {
    const { router, pick } = await openMenu();
    pick("Settings");
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/projects/CAGE/settings");
    }, slow);
  });

  it.each([
    ["Duplicate", "Duplicate project"],
    ["Save as template", "Save as template"],
    ["Delete", "Delete Cage?"],
  ])("asks first with %s", async (item, title) => {
    const { pick } = await openMenu();
    pick(item);
    expect(await screen.findByRole("dialog", { name: title })).toBeDefined();
  });

  it("leaves out deleting for who may not", async () => {
    const { menu } = await openMenu("member");
    expect(within(menu).getByRole("menuitem", { name: "Archive" })).toBeDefined();
    expect(within(menu).queryByRole("menuitem", { name: "Delete" })).toBeNull();
  });
});
