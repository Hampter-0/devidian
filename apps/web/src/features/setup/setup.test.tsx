import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

let api: ReturnType<typeof installFakeApi>;

beforeEach(() => {
  api = installFakeApi({ setupRequired: true, signedIn: false });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("setup wizard", () => {
  it("sends a fresh install to the setup page", async () => {
    renderApp("/");

    expect(await screen.findByRole("heading", { name: "Set up Devidian" }, slow)).toBeDefined();
  });

  it("is not reachable once setup is complete", async () => {
    api.setupRequired = false;
    api.signedIn = true;
    renderApp("/setup");

    expect(await screen.findByRole("heading", { name: "Home" }, slow)).toBeDefined();
  });

  it("shows field errors before sending anything", async () => {
    renderApp("/setup");
    await screen.findByLabelText("Setup code", {}, slow);
    fill("Setup code", "ABCD-EFGH-JKMN");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    fireEvent.click(await screen.findByRole("button", { name: "Create workspace" }));

    expect(screen.getByText("Enter a workspace name")).toBeDefined();
    expect(
      api.requests.some((request) => request.method === "POST" && request.url === "/api/setup"),
    ).toBe(false);
  });

  it("creates the workspace, signs in and opens the app", async () => {
    renderApp("/setup");
    await screen.findByLabelText("Setup code", {}, slow);
    fill("Setup code", "ABCD-EFGH-JKMN");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    await screen.findByRole("heading", { name: "Create your workspace" });
    fill("Workspace name", "Acme");
    fill("Your name", "Jane Doe");
    fill("Email", "jane@example.com");
    fill("Password", "correct-horse-battery");
    fireEvent.click(screen.getByRole("button", { name: "Create workspace" }));

    expect(await screen.findByRole("heading", { name: "Home" }, slow)).toBeDefined();
    expect(
      api.requests.find((request) => request.url === "/api/setup" && request.method === "POST")
        ?.body,
    ).toEqual({
      code: "ABCD-EFGH-JKMN",
      workspaceName: "Acme",
      name: "Jane Doe",
      email: "jane@example.com",
      password: "correct-horse-battery",
    });
    expect(api.requests.some((request) => request.url === "/api/auth/sign-in/email")).toBe(true);
  });
});
