import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { TWO_FACTOR_NEEDED } from "@devidian/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testPassword } from "../../testing/fake-api.js";
import { testTotpCode } from "../../testing/fake-two-factor.js";

const required = () => ({ twoFactorPolicy: { required: true, missing: ["Jane Doe"] } });
const setUp = { name: "Set up two-step verification" };

async function confirmPassword(button: string, submit: string) {
  fireEvent.click(await screen.findByRole("button", { name: button }, slow));
  const dialog = await screen.findByRole("dialog");
  fireEvent.change(within(dialog).getByLabelText("Your password"), {
    target: { value: testPassword },
  });
  fireEvent.click(within(dialog).getByRole("button", { name: submit }));
  return dialog;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("a workspace that requires two-step verification", () => {
  it("asks for it first, then goes on to the page you wanted", async () => {
    installFakeApi(required());
    const router = renderApp("/settings/account?error=x");

    await screen.findByRole("heading", setUp, slow);
    await confirmPassword("Use email codes", "Turn on");

    await waitFor(() => {
      expect(router.state.location.href).toBe("/settings/account?error=x");
    }, slow);
    expect(await screen.findByRole("button", { name: "Set up again" }, slow)).toBeDefined();
    expect(screen.queryByRole("button", { name: "Turn off" })).toBeNull();
  });

  it("shows the backup codes before it goes on", async () => {
    installFakeApi(required());
    const router = renderApp("/");

    const dialog = await confirmPassword("Set up authenticator app", "Continue");
    fireEvent.change(await within(dialog).findByLabelText("Code from the app"), {
      target: { value: testTotpCode },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Turn on" }));
    await within(dialog).findByRole("list", { name: "Backup codes" });
    expect(router.state.location.pathname).toBe("/set-up-two-factor");
    fireEvent.click(within(dialog).getByRole("button", { name: "I saved them" }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/");
    }, slow);
  });

  it("never sends you to another site, and lets you sign out", async () => {
    const api = installFakeApi();
    const router = renderApp("/set-up-two-factor?redirect=//example.com");
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/");
    }, slow);

    api.twoFactorPolicy.required = true;
    window.dispatchEvent(new Event(TWO_FACTOR_NEEDED));
    await screen.findByRole("heading", setUp, slow);
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));

    expect(await screen.findByRole("heading", { name: /^Sign in to/ }, slow)).toBeDefined();
  });

  it("doesn't offer email codes when the server can't send them", async () => {
    installFakeApi({ ...required(), emailCodes: false });
    renderApp("/");

    await screen.findByRole("button", { name: "Set up authenticator app" }, slow);
    expect(screen.queryByRole("button", { name: "Use email codes" })).toBeNull();
  });
});

describe("the setting for it", () => {
  const optional = () => ({
    twoFactorPolicy: { required: false, missing: ["Jack Doe", "John Doe"] },
  });

  async function requireIt() {
    const section = await screen.findByLabelText("Everyone has to use it", {}, slow);
    fireEvent.click(section);
    const form = section.closest("form");
    if (form) {
      fireEvent.submit(form);
    }
  }

  it("shows who is left and saves", async () => {
    const api = installFakeApi({ twoFactorEnabled: true, ...optional() });
    renderApp("/settings/members");

    expect(
      await screen.findByText("Not set up yet: Jack Doe and John Doe.", {}, slow),
    ).toBeDefined();
    await requireIt();

    expect(await screen.findByText("Saved.")).toBeDefined();
    expect(api.twoFactorPolicy.required).toBe(true);
  });

  it("tells an admin without it to start with their own account", async () => {
    installFakeApi(optional());
    renderApp("/settings/members");
    await requireIt();

    expect(await screen.findByText(/for your own account first/)).toBeDefined();
  });

  it("is not there for members", async () => {
    installFakeApi({ role: "member" });
    renderApp("/settings/members");

    await screen.findByRole("heading", { name: "Members" }, slow);
    expect(screen.queryByLabelText("Everyone has to use it")).toBeNull();
  });
});
