import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, testPassword } from "../../testing/fake-api.js";

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

async function signInWith(password: string) {
  await screen.findByRole("heading", { name: "Sign in to Company" }, slow);
  fill("Email", "jane@example.com");
  fill("Password", password);
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("auth", () => {
  it("sends signed-out visitors to the login page and back after signing in", async () => {
    installFakeApi({ signedIn: false });
    const router = renderApp("/inbox");

    await signInWith(testPassword);

    expect(await screen.findByRole("heading", { name: "Inbox" }, slow)).toBeDefined();
    expect(router.state.location.pathname).toBe("/inbox/activity");
  });

  it("shows an error for a wrong password", async () => {
    installFakeApi({ signedIn: false });
    renderApp("/");

    await signInWith("wrong-password");

    expect((await screen.findByRole("alert")).textContent).toBe("Incorrect email or password.");
  });

  it("sends signed-in users away from the login page", async () => {
    installFakeApi();
    renderApp("/login");

    expect(await screen.findByRole("heading", { name: "Home" }, slow)).toBeDefined();
  });

  it("ignores redirects to other sites", async () => {
    installFakeApi({ signedIn: false });
    const router = renderApp("/login?redirect=//evil.example.com");

    await signInWith(testPassword);

    await screen.findByRole("heading", { name: "Home" }, slow);
    expect(router.state.location.pathname).toBe("/");
  });

  it("signs out from the account menu", async () => {
    const api = installFakeApi();
    renderApp("/");

    const menu = await screen.findByRole("button", { name: "Account menu" }, slow);
    fireEvent.keyDown(menu, { key: "Enter" });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Sign out" }));

    expect(await screen.findByRole("heading", { name: "Sign in to Company" }, slow)).toBeDefined();
    expect(api.signedIn).toBe(false);
  });
});
