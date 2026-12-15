import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testPassword } from "../../testing/fake-api.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

describe("password settings", () => {
  it("changes your password and can sign out other devices", async () => {
    const api = installFakeApi();
    renderApp("/settings/account");

    await screen.findByLabelText("Current password", {}, slow);
    fill("Current password", testPassword);
    fill("New password", "hampter-new-password");
    fill("Confirm new password", "hampter-new-password");
    fireEvent.click(screen.getByLabelText("Sign out on your other devices"));
    fireEvent.click(screen.getByRole("button", { name: "Change password" }));

    expect(await screen.findByText("Password changed")).toBeDefined();
    const request = api.requests.find((r) => r.url === "/api/auth/change-password");
    expect(request?.body).toEqual({
      currentPassword: testPassword,
      newPassword: "hampter-new-password",
      revokeOtherSessions: true,
    });
  });

  it("says when the current password is wrong", async () => {
    installFakeApi();
    renderApp("/settings/account");

    await screen.findByLabelText("Current password", {}, slow);
    fill("Current password", "not-my-password");
    fill("New password", "hampter-new-password");
    fill("Confirm new password", "hampter-new-password");
    fireEvent.click(screen.getByRole("button", { name: "Change password" }));

    expect(await screen.findByText("That's not your current password.")).toBeDefined();
  });

  it("lets a GitHub-only account set a password", async () => {
    installFakeApi({ github: true, accounts: [{ id: "github-1", providerId: "github" }] });
    renderApp("/settings/account");

    await screen.findByText(/Add a password to also sign in/, {}, slow);
    fill("New password", "hampter-new-password");
    fill("Confirm new password", "hampter-new-password");
    fireEvent.click(screen.getByRole("button", { name: "Set password" }));

    await waitFor(() => {
      expect(screen.getByLabelText("Current password")).toBeDefined();
    });
  });
});
