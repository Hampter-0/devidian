import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeMember } from "../../testing/fake-members.js";

const owner = { ...fakeMember("Jane Doe", "owner"), id: testUser.id };
const member = fakeMember("Hampter", "member");
const backend = {
  id: "00000000-0000-4000-8000-0000000000b1",
  name: "Backend",
  memberIds: [owner.id],
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("teams settings", () => {
  it("creates the first team", async () => {
    const api = installFakeApi({ members: [owner] });
    renderApp("/settings/teams");

    fireEvent.click(await screen.findByRole("button", { name: "New team" }, slow));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Team name"), { target: { value: "Design" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    const list = await screen.findByRole("list", { name: "Teams" });
    expect(within(list).getByText("Design")).toBeDefined();
    expect(api.teams.map((t) => t.name)).toEqual(["Design"]);
  });

  it("changes who is in a team", async () => {
    const api = installFakeApi({ members: [owner, member], teams: [{ ...backend }] });
    renderApp("/settings/teams");

    fireEvent.pointerDown(
      await screen.findByRole("button", { name: "Actions for Backend" }, slow),
      { button: 0, ctrlKey: false },
    );
    fireEvent.click(await screen.findByRole("menuitem", { name: "Manage members" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("checkbox", { name: /Jane Doe/ }));
    fireEvent.click(within(dialog).getByRole("checkbox", { name: /Hampter/ }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(api.teams[0]?.memberIds).toEqual([member.id]);
    });
  });

  it("shows teams without controls to members", async () => {
    installFakeApi({ role: "member", members: [owner, member], teams: [{ ...backend }] });
    renderApp("/settings/teams");

    await screen.findByRole("list", { name: "Teams" }, slow);

    expect(screen.queryByRole("button", { name: "New team" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Actions for Backend" })).toBeNull();
  });
});

describe("teams on invites", () => {
  it("sends the chosen teams with the invite", async () => {
    const api = installFakeApi({ members: [owner], teams: [{ ...backend }] });
    renderApp("/settings/members");

    fireEvent.click(await screen.findByRole("button", { name: "Invite" }, slow));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByLabelText("Backend"));
    fireEvent.click(within(dialog).getByRole("button", { name: "Create invite" }));

    await waitFor(() => {
      const request = api.requests.find((r) => r.url === "/api/invites" && r.method === "POST");
      expect(request?.body).toEqual({ role: "member", teamIds: [backend.id], maxUses: 1 });
    });
  });
});
