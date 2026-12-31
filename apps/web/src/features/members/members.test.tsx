import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeMember, validInviteToken } from "../../testing/fake-members.js";

const owner = { ...fakeMember("Jane Doe", "owner"), id: testUser.id };
const admin = fakeMember("John Doe", "admin");
const member = fakeMember("Hampter", "member");

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function openInviteDialog() {
  fireEvent.click(await screen.findByRole("button", { name: "Invite" }, slow));
  return screen.findByRole("dialog");
}

describe("members settings", () => {
  it("lists members with their roles", async () => {
    installFakeApi({ members: [owner, admin, member] });
    renderApp("/settings/members");

    const list = await screen.findByRole("list", { name: "Members" }, slow);

    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    expect(within(list).getByText("(you)")).toBeDefined();
    expect(within(list).getByText("Admin")).toBeDefined();
  });

  it("creates an invite link and shows it once", async () => {
    const api = installFakeApi({ members: [owner] });
    renderApp("/settings/members");

    const dialog = await openInviteDialog();
    fireEvent.change(within(dialog).getByLabelText("Role"), { target: { value: "admin" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Create invite" }));

    const link = await within(dialog).findByLabelText<HTMLInputElement>("Invite link");
    expect(link.value).toBe(api.inviteUrl);
    expect(api.requests.find((r) => r.url === "/api/invites" && r.method === "POST")?.body).toEqual(
      { role: "admin", teamIds: [], maxUses: 1 },
    );
  });

  it("makes a link for more people and shows how many joined", async () => {
    const api = installFakeApi({ members: [owner] });
    renderApp("/settings/members");

    const dialog = await openInviteDialog();
    const people = within(dialog).getByLabelText("How many people can use the link");
    const create = within(dialog).getByRole("button", { name: "Create invite" });
    fireEvent.change(people, { target: { value: "0" } });
    fireEvent.click(create);
    expect(await within(dialog).findByText("Enter a number from 1 to 1000")).toBeDefined();
    fireEvent.change(people, { target: { value: "5" } });
    fireEvent.click(create);

    expect(await within(dialog).findByText(/The link works for 5 people/)).toBeDefined();
    expect(api.invites[0]?.maxUses).toBe(5);
    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    const pending = await screen.findByRole("list", { name: "Pending invites" });
    expect(within(pending).getByText(/0 of 5 joined/)).toBeDefined();
  });

  it("emails an invite and lists it as pending", async () => {
    installFakeApi({ members: [owner] });
    renderApp("/settings/members");

    const dialog = await openInviteDialog();
    fireEvent.change(within(dialog).getByLabelText("Email"), {
      target: { value: "hampter@example.com" },
    });
    expect(within(dialog).queryByLabelText("How many people can use the link")).toBeNull();
    fireEvent.click(within(dialog).getByRole("button", { name: "Create invite" }));

    expect(
      await within(dialog).findByText(/We emailed an invite to hampter@example.com/),
    ).toBeDefined();
    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    const pending = await screen.findByRole("list", { name: "Pending invites" });
    expect(within(pending).getByText("hampter@example.com")).toBeDefined();
  });

  it("only offers the admin role to the owner", async () => {
    installFakeApi({ role: "admin", members: [owner, { ...admin, id: testUser.id }] });
    renderApp("/settings/members");

    const dialog = await openInviteDialog();
    const options = within(dialog)
      .getAllByRole("option")
      .map((o) => o.textContent);

    expect(options).toEqual(["Member"]);
  });

  it("removes a member after confirming", async () => {
    const api = installFakeApi({ members: [owner, member] });
    renderApp("/settings/members");

    fireEvent.pointerDown(
      await screen.findByRole("button", { name: "Actions for Hampter" }, slow),
      { button: 0, ctrlKey: false },
    );
    fireEvent.click(await screen.findByRole("menuitem", { name: "Remove from workspace" }));
    fireEvent.click(await screen.findByRole("button", { name: "Remove" }));

    await waitFor(() => {
      expect(api.members.map((m) => m.name)).toEqual(["Jane Doe"]);
    });
  });

  it("shows members without invite controls to regular members", async () => {
    installFakeApi({ role: "member", members: [owner, { ...member, id: testUser.id }] });
    renderApp("/settings/members");

    await screen.findByRole("list", { name: "Members" }, slow);

    expect(screen.queryByRole("button", { name: "Invite" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Actions for/ })).toBeNull();
  });
});

describe("joining with an invite", () => {
  const preview = {
    workspaceName: "Company",
    email: "hampter@example.com",
    role: "member" as const,
    selfRegistered: false,
  };

  it("creates the account with the invited email and signs in", async () => {
    const api = installFakeApi({ signedIn: false, invitePreview: preview });
    const router = renderApp(`/join/${validInviteToken}`);

    await screen.findByRole("heading", { name: "Join Company" }, slow);
    expect(screen.getByLabelText<HTMLInputElement>("Email").disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Hampter" } });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "correct-horse-battery" },
    });
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "correct-horse-battery" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Join workspace" }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/");
    });
    const join = api.requests.find((r) => r.method === "POST" && r.url.startsWith("/api/join/"));
    expect(join?.body).toMatchObject({ name: "Hampter", email: "hampter@example.com" });
  });

  it("explains when the invite is no longer valid", async () => {
    installFakeApi({ signedIn: false });
    renderApp("/join/used-token");

    expect(await screen.findByRole("heading", { name: "Invite not valid" }, slow)).toBeDefined();
  });
});
