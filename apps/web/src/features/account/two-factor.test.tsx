import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testPassword } from "../../testing/fake-api.js";
import { testBackupCodes, testTotpCode } from "../../testing/fake-two-factor.js";

async function openDialog(button: string) {
  fireEvent.click(await screen.findByRole("button", { name: button }, slow));
  return screen.findByRole("dialog");
}

function confirmPassword(dialog: HTMLElement, password: string, submit: string) {
  fireEvent.change(within(dialog).getByLabelText("Your password"), {
    target: { value: password },
  });
  fireEvent.click(within(dialog).getByRole("button", { name: submit }));
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("two-step verification settings", () => {
  it("sets up an authenticator app and shows the backup codes once", async () => {
    installFakeApi();
    renderApp("/settings/account");

    const dialog = await openDialog("Set up authenticator app");
    confirmPassword(dialog, testPassword, "Continue");
    expect(await within(dialog).findByRole("img", { name: /QR code/ })).toBeDefined();
    expect(within(dialog).getByLabelText<HTMLInputElement>("Setup key").value).toBe(
      "JBSWY3DPEHPK3PXP",
    );
    fireEvent.change(within(dialog).getByLabelText("Code from the app"), {
      target: { value: testTotpCode },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Turn on" }));

    const codes = await within(dialog).findByRole("list", { name: "Backup codes" });
    expect(codes.textContent).toContain(testBackupCodes[0]);
    fireEvent.click(within(dialog).getByRole("button", { name: "I saved them" }));

    expect(await screen.findByText("Authenticator app")).toBeDefined();
    expect(screen.getByRole("button", { name: "New backup codes" })).toBeDefined();
  });

  it("turns on email codes after checking your password", async () => {
    installFakeApi();
    renderApp("/settings/account");

    const dialog = await openDialog("Use email codes");
    confirmPassword(dialog, "not-my-password", "Turn on");
    expect(await within(dialog).findByText("That's not your password.")).toBeDefined();
    confirmPassword(dialog, testPassword, "Turn on");

    expect(await screen.findByText("Email codes")).toBeDefined();
  });

  it("turns it off", async () => {
    installFakeApi({ twoFactorEnabled: true, authenticator: true });
    renderApp("/settings/account");

    const dialog = await openDialog("Turn off");
    confirmPassword(dialog, testPassword, "Turn off");

    expect(await screen.findByRole("button", { name: "Use email codes" })).toBeDefined();
  });

  it("asks GitHub-only accounts to set a password first", async () => {
    installFakeApi({ github: true, accounts: [{ id: "github-1", providerId: "github" }] });
    renderApp("/settings/account");

    expect(await screen.findByText("Set a password first.", {}, slow)).toBeDefined();
    expect(screen.queryByRole("button", { name: "Use email codes" })).toBeNull();
  });
});
