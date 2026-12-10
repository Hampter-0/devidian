import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, validResetToken } from "../../testing/fake-api.js";

let api: ReturnType<typeof installFakeApi>;

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

async function setNewPassword(password: string, confirm: string) {
  await screen.findByRole("heading", { name: "Choose a new password" }, slow);
  fill("New password", password);
  fill("Confirm new password", confirm);
  fireEvent.click(screen.getByRole("button", { name: "Set new password" }));
}

beforeEach(() => {
  api = installFakeApi({ signedIn: false });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("password reset", () => {
  it("requests a reset link from the login page", async () => {
    renderApp("/login");

    fireEvent.click(await screen.findByRole("link", { name: "Forgot password?" }, slow));
    await screen.findByRole("heading", { name: "Reset your password" }, slow);
    fill("Email", "Jane@Example.com");
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeDefined();
    const request = api.requests.find((r) => r.url === "/api/auth/request-password-reset");
    expect(request?.body).toEqual({ email: "jane@example.com" });
  });

  it("checks that both passwords match", async () => {
    renderApp(`/reset-password?token=${validResetToken}`);

    await setNewPassword("a-brand-new-password", "something-else");

    expect(screen.getByText("Passwords don't match")).toBeDefined();
    expect(api.requests.some((r) => r.url === "/api/auth/reset-password")).toBe(false);
  });

  it("sets a new password", async () => {
    renderApp(`/reset-password?token=${validResetToken}`);

    await setNewPassword("a-brand-new-password", "a-brand-new-password");

    expect(await screen.findByRole("heading", { name: "Password changed" })).toBeDefined();
    const request = api.requests.find((r) => r.url === "/api/auth/reset-password");
    expect(request?.body).toEqual({ token: validResetToken, newPassword: "a-brand-new-password" });
  });

  it("explains when the link has expired", async () => {
    renderApp("/reset-password?token=expired-token");

    await setNewPassword("a-brand-new-password", "a-brand-new-password");

    expect(await screen.findByRole("heading", { name: "Link expired" })).toBeDefined();
    expect(screen.getByRole("link", { name: "Request a new link" })).toBeDefined();
  });

  it("shows the expired message when the link has no token", async () => {
    renderApp("/reset-password");

    expect(await screen.findByRole("heading", { name: "Link expired" }, slow)).toBeDefined();
  });
});
