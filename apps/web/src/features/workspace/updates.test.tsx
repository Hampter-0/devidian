import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const latest = {
  name: "1.1.0",
  madeAt: new Date().toISOString(),
  url: "https://github.com/Hampter-0/devidian/releases/tag/v1.1.0",
};

describe("the updates tab", () => {
  it("checks when it opens and shows what is new", async () => {
    const api = installFakeApi();
    api.updates = { ...api.updates, latest, isNew: true, changes: ["Add a wheel"] };
    renderApp("/settings/updates");

    expect(await screen.findByText("Update available", {}, slow)).toBeDefined();
    expect(screen.getByText("1.0.0")).toBeDefined();
    expect(screen.getByText("1.1.0")).toBeDefined();
    expect(screen.getByText("Add a wheel")).toBeDefined();
    await waitFor(() => {
      expect(api.requests.filter(({ url }) => url === "/api/updates/check")).toHaveLength(1);
    });
  });

  it("checks again with the button, and not by itself after a recent check", async () => {
    const api = installFakeApi();
    api.updates = { ...api.updates, latest, checkedAt: new Date().toISOString() };
    renderApp("/settings/updates");

    expect(await screen.findByText("Up to date", {}, slow)).toBeDefined();
    expect(api.requests.some(({ url }) => url === "/api/updates/check")).toBe(false);
    api.updates = { ...api.updates, isNew: true };
    fireEvent.click(screen.getByRole("button", { name: "Check for updates" }));
    expect(await screen.findByText("Update available")).toBeDefined();
  });

  it("copies the command", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    installFakeApi();
    renderApp("/settings/updates");

    fireEvent.click(await screen.findByRole("button", { name: "Copy command" }, slow));
    expect(await screen.findByText("Command copied")).toBeDefined();
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("docker compose pull"));
  });

  it("tells when GitHub can't be reached", async () => {
    const api = installFakeApi();
    api.updates.problem = "Could not ask GitHub for the newest version. Try again later.";
    renderApp("/settings/updates");
    expect((await screen.findByRole("alert", {}, slow)).textContent).toMatch(/Could not ask/);
    expect(screen.getByText("Unknown")).toBeDefined();
  });
});
