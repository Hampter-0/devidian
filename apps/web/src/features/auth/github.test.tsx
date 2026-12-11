import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";

const githubAccount = { id: "github-1", providerId: "github" };
const passwordAccount = { id: "credential-1", providerId: "credential" };

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("GitHub sign-in", () => {
  it("hides the GitHub button when the server has no GitHub app", async () => {
    installFakeApi({ signedIn: false });
    renderApp("/login");

    await screen.findByRole("heading", { name: "Sign in to Company" }, slow);
    expect(screen.queryByRole("button", { name: "Continue with GitHub" })).toBeNull();
  });

  it("starts GitHub sign-in and comes back to the requested page", async () => {
    const api = installFakeApi({ signedIn: false, github: true });
    renderApp("/login?redirect=/inbox");

    fireEvent.click(await screen.findByRole("button", { name: "Continue with GitHub" }, slow));

    await waitFor(() => {
      const request = api.requests.find((r) => r.url === "/api/auth/sign-in/social");
      expect(request?.body).toEqual({
        provider: "github",
        callbackURL: "/inbox",
        errorCallbackURL: "/login",
      });
    });
  });

  it("explains when a GitHub user has no account", async () => {
    installFakeApi({ signedIn: false, github: true });
    renderApp("/login?error=signup_disabled");

    expect((await screen.findByRole("alert", {}, slow)).textContent).toContain(
      "There is no account for this GitHub email",
    );
  });
});

describe("connected accounts", () => {
  it("connects GitHub from settings", async () => {
    const api = installFakeApi({ github: true });
    renderApp("/settings");

    fireEvent.click(await screen.findByRole("button", { name: "Connect" }, slow));

    await waitFor(() => {
      expect(api.requests.some((r) => r.url === "/api/auth/link-social")).toBe(true);
    });
  });

  it("disconnects GitHub when a password is also set", async () => {
    const api = installFakeApi({ github: true, accounts: [passwordAccount, githubAccount] });
    renderApp("/settings");

    fireEvent.click(await screen.findByRole("button", { name: "Disconnect" }, slow));

    expect(await screen.findByRole("button", { name: "Connect" })).toBeDefined();
    expect(api.accounts).toEqual([passwordAccount]);
  });

  it("does not offer to disconnect the only sign-in method", async () => {
    installFakeApi({ github: true, accounts: [githubAccount] });
    renderApp("/settings");

    expect(await screen.findByText("Only sign-in method", {}, slow)).toBeDefined();
    expect(screen.queryByRole("button", { name: "Disconnect" })).toBeNull();
  });
});
