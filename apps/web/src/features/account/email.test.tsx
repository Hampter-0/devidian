import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testPassword } from "../../testing/fake-api.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function submitChange(password: string) {
  fireEvent.change(await screen.findByLabelText("New email", {}, slow), {
    target: { value: "hampter@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Your password"), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: "Change email" }));
}

describe("email settings", () => {
  it("sends a confirmation link to the new address", async () => {
    const api = installFakeApi();
    renderApp("/settings/account");

    await submitChange(testPassword);

    expect(
      await screen.findByText(/Check hampter@example.com for a confirmation link/),
    ).toBeDefined();
    const request = api.requests.find((r) => r.url === "/api/account/email");
    expect(request?.body).toEqual({ newEmail: "hampter@example.com", password: testPassword });
  });

  it("says when the password is wrong", async () => {
    installFakeApi();
    renderApp("/settings/account");

    await submitChange("not-my-password");

    expect(await screen.findByText("That's not your password.")).toBeDefined();
  });

  it("confirms the change after following the link", async () => {
    installFakeApi();
    renderApp("/settings/account?emailChange=done");

    expect(await screen.findByText("Your email is now jane@example.com.", {}, slow)).toBeDefined();
  });

  it("explains an expired link", async () => {
    installFakeApi();
    renderApp("/settings/account?emailChange=done&error=TOKEN_EXPIRED");

    expect(await screen.findByText(/invalid or expired/, {}, slow)).toBeDefined();
  });

  it("asks GitHub-only accounts to set a password first", async () => {
    installFakeApi({ github: true, accounts: [{ id: "github-1", providerId: "github" }] });
    renderApp("/settings/account");

    expect(await screen.findByText(/then you can change your email/, {}, slow)).toBeDefined();
    expect(screen.queryByLabelText("New email")).toBeNull();
  });
});
