import * as browser from "@simplewebauthn/browser";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { fakePasskey } from "../../testing/fake-passkeys.js";

vi.mock("@simplewebauthn/browser", async (original) => ({
  ...(await original<typeof browser>()),
  browserSupportsWebAuthn: vi.fn(),
  browserSupportsWebAuthnAutofill: vi.fn(),
  startAuthentication: vi.fn(),
  startRegistration: vi.fn(),
}));

const answer = { id: "phone", rawId: "phone", type: "public-key" };
const closed = Object.assign(new Error("Not allowed"), { name: "NotAllowedError" });

beforeEach(() => {
  vi.mocked(browser.browserSupportsWebAuthn).mockReturnValue(true);
  vi.mocked(browser.browserSupportsWebAuthnAutofill).mockResolvedValue(false);
  vi.mocked(browser.startRegistration).mockResolvedValue(answer as never);
  vi.mocked(browser.startAuthentication).mockResolvedValue(answer as never);
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

const press = async (name: string) => {
  fireEvent.click(await screen.findByRole("button", { name }, slow));
};
const write = (label: string, value: string) => {
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.change(dialog.getByLabelText(label), { target: { value } });
};

describe("passkeys in the settings", () => {
  it("are added, renamed and removed", async () => {
    const api = installFakeApi();
    renderApp("/settings/account");

    await press("Add a passkey");
    write("Name", "Laptop");
    await press("Continue");
    await press("Rename Laptop");
    write("Name", "Phone");
    await press("Save");
    await press("Remove Phone");
    await press("Remove");

    await waitFor(() => {
      expect(api.passkeys).toEqual([]);
      expect(screen.queryByText("Phone")).toBeNull();
    });
    expect(api.requests.find(({ url }) => url.endsWith("verify-registration"))?.body).toEqual({
      response: answer,
      name: "Laptop",
    });
  });

  it("ask to sign in again when that was long ago", async () => {
    installFakeApi({ freshSession: false });
    const router = renderApp("/settings/account");

    await press("Add a passkey");
    await press("Continue");
    await press("Sign in again");

    expect(await screen.findByRole("button", { name: "Sign in" }, slow)).toBeDefined();
    expect(router.state.location.search).toEqual({ redirect: "/settings/account" });
  });

  it("say nothing when someone closes the window of the browser", async () => {
    vi.mocked(browser.startRegistration).mockRejectedValue(closed);
    installFakeApi();
    renderApp("/settings/account");

    await press("Add a passkey");
    await press("Continue");

    await waitFor(() => {
      expect(browser.startRegistration).toHaveBeenCalled();
      const button = screen.getByRole<HTMLButtonElement>("button", { name: "Continue" });
      expect(button.disabled).toBe(false);
    });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("can still be removed in a browser without them", async () => {
    vi.mocked(browser.browserSupportsWebAuthn).mockReturnValue(false);
    installFakeApi({ passkeys: [fakePasskey("Phone")] });
    renderApp("/settings/account");

    expect(await screen.findByRole("button", { name: "Remove Phone" }, slow)).toBeDefined();
    expect(screen.queryByRole("button", { name: "Add a passkey" })).toBeNull();
  });
});

describe("signing in with a passkey", () => {
  it("goes where someone wanted to go", async () => {
    installFakeApi({ signedIn: false });
    const router = renderApp("/login?redirect=/my-tasks");

    await press("Sign in with a passkey");

    await waitFor(() => {
      expect(router.state.location.pathname).toContain("/my-tasks");
    }, slow);
  });

  it("is offered in the email field too", async () => {
    vi.mocked(browser.browserSupportsWebAuthnAutofill).mockResolvedValue(true);
    installFakeApi({ signedIn: false });
    const router = renderApp("/login");

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/");
    }, slow);
    expect(vi.mocked(browser.startAuthentication).mock.calls[0]?.[0].useBrowserAutofill).toBe(true);
  });

  it("isn't there in a browser without them", async () => {
    vi.mocked(browser.browserSupportsWebAuthn).mockReturnValue(false);
    installFakeApi({ signedIn: false });
    renderApp("/login");

    expect(await screen.findByRole("button", { name: "Sign in" }, slow)).toBeDefined();
    expect(screen.queryByRole("button", { name: "Sign in with a passkey" })).toBeNull();
  });
});
