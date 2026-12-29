import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testUser } from "../../testing/fake-api.js";
import { fakeMember, temporaryPassword, validInviteToken } from "../../testing/fake-members.js";

const owner = { ...fakeMember("Jane Doe", "owner"), id: testUser.id };

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("adding a user", () => {
  it("shows the temporary password once", async () => {
    const api = installFakeApi({ members: [owner] });
    renderApp("/settings/members");

    fireEvent.click(await screen.findByRole("button", { name: "Add user" }, slow));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Name"), { target: { value: "Hampter" } });
    fireEvent.change(within(dialog).getByLabelText("Email"), {
      target: { value: "hampter@example.com" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Add user" }));

    const password = await within(dialog).findByLabelText<HTMLInputElement>("Temporary password");
    expect(password.value).toBe(temporaryPassword);
    expect(api.members.map((m) => m.name)).toContain("Hampter");
  });
});

describe("temporary passwords", () => {
  it("sends people to choose their own password first", async () => {
    const api = installFakeApi({ mustChangePassword: true });
    const router = renderApp("/inbox");

    await screen.findByRole("heading", { name: "Choose your password" }, slow);
    fireEvent.change(screen.getByLabelText("New password"), {
      target: { value: "my-own-password-123" },
    });
    fireEvent.change(screen.getByLabelText("Confirm new password"), {
      target: { value: "my-own-password-123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save password" }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/");
    });
    expect(api.mustChangePassword).toBe(false);
  });
});

describe("joining with GitHub", () => {
  const preview = {
    workspaceName: "Company",
    email: "hampter@example.com",
    role: "member" as const,
    selfRegistered: false,
  };

  it("prepares the invite before going to GitHub", async () => {
    const api = installFakeApi({ signedIn: false, github: true, invitePreview: preview });
    renderApp(`/join/${validInviteToken}`);

    fireEvent.click(await screen.findByRole("button", { name: "Continue with GitHub" }, slow));

    await waitFor(() => {
      const social = api.requests.find((r) => r.url === "/api/auth/sign-in/social");
      expect(social?.body).toMatchObject({ requestSignUp: true, callbackURL: "/" });
    });
    const urls = api.requests.map((r) => r.url);
    expect(urls.indexOf(`/api/join/${validInviteToken}/github`)).toBeLessThan(
      urls.indexOf("/api/auth/sign-in/social"),
    );
  });

  it("explains a GitHub email that doesn't match the invite", async () => {
    installFakeApi({ signedIn: false, github: true, invitePreview: preview });
    renderApp(`/join/${validInviteToken}?error=unable_to_create_user`);

    expect((await screen.findByRole("alert", {}, slow)).textContent).toContain(
      "hampter@example.com",
    );
  });
});
