import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../../testing/fake-api.js";
import { fakeMember } from "../../../testing/fake-members.js";
import { fakeProject } from "../../../testing/fake-projects.js";
import { fakeRole } from "../../../testing/fake-roles.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("project roles", () => {
  it("are added from a suggestion or with a name of your own", async () => {
    const api = installFakeApi();
    renderApp("/settings/roles");
    const suggestions = await screen.findByRole("group", { name: "Suggested roles" }, slow);
    fireEvent.click(within(suggestions).getByRole("button", { name: "Scrum master" }));
    const roles = await screen.findByRole("list", { name: "Project roles" }, slow);
    expect(within(roles).getByText("Scrum master")).toBeDefined();
    expect(within(suggestions).queryByRole("button", { name: "Scrum master" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "New role" }));
    const name = await screen.findByLabelText("Role name");
    fireEvent.change(name, { target: { value: "scrum master" } });
    fireEvent.click(screen.getByRole("button", { name: "Save role" }));
    expect(await screen.findByText("There is already a role with this name.")).toBeDefined();
    fireEvent.change(name, { target: { value: "Hampter keeper" } });
    fireEvent.click(screen.getByRole("button", { name: "Save role" }));
    expect(await within(roles).findByText("Hampter keeper", undefined, slow)).toBeDefined();
    expect(api.projectRoles).toHaveLength(2);
  });

  it("can be changed and deleted", async () => {
    const api = installFakeApi({ projectRoles: [fakeRole("Tester")] });
    renderApp("/settings/roles");
    const open = async (role: string, item: string) => {
      const button = await screen.findByRole("button", { name: `Actions for ${role}` }, slow);
      fireEvent.pointerDown(button, { button: 0, ctrlKey: false });
      fireEvent.click(await screen.findByRole("menuitem", { name: item }));
    };
    await open("Tester", "Edit");
    fireEvent.change(await screen.findByLabelText("Role name"), { target: { value: "QA" } });
    fireEvent.click(screen.getByRole("button", { name: "Save role" }));
    await open("QA", "Delete role");
    fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
    expect(await screen.findByText("There are no roles yet.", undefined, slow)).toBeDefined();
    expect(api.projectRoles).toEqual([]);
  });

  it("are only for admins to manage", async () => {
    installFakeApi({ role: "member", projectRoles: [fakeRole("Tester")] });
    renderApp("/settings/roles");
    expect(await screen.findByText("Tester", undefined, slow)).toBeDefined();
    expect(screen.queryByRole("button", { name: "New role" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Actions for Tester" })).toBeNull();
  });

  it("are given to people in the settings of a project", async () => {
    const john = fakeMember("John Doe", "member");
    const role = fakeRole("Note taker");
    const api = installFakeApi({
      projects: [fakeProject("Devidian", "DEV", { memberIds: [testUser.id, john.id] })],
      members: [john],
      projectRoles: [role],
    });
    renderApp("/projects/DEV/settings");
    const list = await screen.findByRole("list", { name: "Roles in this project" }, slow);
    fireEvent.click(within(list).getByRole("button", { name: "Change roles of John Doe" }));
    fireEvent.click(await screen.findByRole("button", { name: "Note taker" }));
    expect(within(list).getByText("Note taker")).toBeDefined();
    await waitFor(() => {
      expect(api.givenRoles).toEqual({ [john.id]: [role.id] });
    });
  });
});
