import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testPassword } from "../../testing/fake-api.js";
import { testBackupCodes, testTotpCode } from "../../testing/fake-two-factor.js";

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

async function signIn() {
  await screen.findByRole("heading", { name: "Sign in to Company" }, slow);
  fill("Email", "jane@example.com");
  fill("Password", testPassword);
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
  await screen.findByRole("heading", { name: "Two-step verification" });
}

function enterCode(label: string, code: string) {
  fill(label, code);
  fireEvent.click(screen.getByRole("button", { name: "Verify" }));
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("signing in with two-step verification", () => {
  it("asks for the authenticator code after the password", async () => {
    const api = installFakeApi({ signedIn: false, twoFactorEnabled: true, authenticator: true });
    renderApp("/inbox");
    await signIn();

    fireEvent.click(screen.getByLabelText("Trust this device for 30 days"));
    enterCode("Code from your authenticator app", testTotpCode);

    expect(await screen.findByRole("heading", { name: "Inbox" }, slow)).toBeDefined();
    const verify = api.requests.find((r) => r.url === "/api/auth/two-factor/verify-totp");
    expect(verify?.body).toEqual({ code: testTotpCode, trustDevice: true });
  });

  it("says when the code is wrong", async () => {
    installFakeApi({ signedIn: false, twoFactorEnabled: true, authenticator: true });
    renderApp("/");
    await signIn();

    enterCode("Code from your authenticator app", "000000");

    expect(await screen.findByText("That code isn't right.")).toBeDefined();
  });

  it("emails a code right away when that's the only option", async () => {
    const api = installFakeApi({ signedIn: false, twoFactorEnabled: true });
    renderApp("/");
    await signIn();

    expect(api.requests.some((r) => r.url === "/api/auth/two-factor/send-otp")).toBe(true);
    expect(screen.queryByText("Use a backup code")).toBeNull();
    enterCode("Code from your email", testTotpCode);

    expect(await screen.findByRole("heading", { name: "Home" }, slow)).toBeDefined();
  });

  it("lets you use a backup code or an emailed code instead", async () => {
    const api = installFakeApi({ signedIn: false, twoFactorEnabled: true, authenticator: true });
    renderApp("/");
    await signIn();

    fireEvent.click(screen.getByRole("button", { name: "Email me a code instead" }));
    expect(await screen.findByLabelText("Code from your email")).toBeDefined();
    expect(screen.getByText("Sent. Check your inbox.")).toBeDefined();
    expect(api.requests.some((r) => r.url === "/api/auth/two-factor/send-otp")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Use a backup code" }));
    enterCode("Backup code", testBackupCodes[0] ?? "");

    expect(await screen.findByRole("heading", { name: "Home" }, slow)).toBeDefined();
  });
});
