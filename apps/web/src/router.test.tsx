import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp } from "./testing/fake-api.js";

beforeEach(() => {
  installFakeApi();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe("router", () => {
  it("renders the home page inside the app shell", async () => {
    renderApp("/");

    expect(await screen.findByRole("heading", { name: "Home" })).toBeDefined();
    expect(screen.getAllByRole("navigation", { name: "Main" }).length).toBeGreaterThan(0);
  });

  it("navigates with the sidebar", async () => {
    renderApp("/");

    fireEvent.click(await screen.findByRole("link", { name: "Inbox" }));

    expect(await screen.findByRole("heading", { name: "Inbox" })).toBeDefined();
  });

  it("collapses the sidebar and remembers it", async () => {
    renderApp("/");

    fireEvent.click(await screen.findByRole("button", { name: "Toggle sidebar" }));

    expect(screen.queryByText("Collapse")).toBeNull();
    expect(localStorage.getItem("devidian.sidebar.collapsed")).toBe("true");
  });

  it("opens and closes the mobile navigation", async () => {
    renderApp("/");

    fireEvent.click(await screen.findByRole("button", { name: "Open navigation" }));
    expect(screen.getByRole("dialog", { name: "Navigation" })).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Close navigation" }));
    expect(screen.queryByRole("dialog", { name: "Navigation" })).toBeNull();
  });

  it("renders the not found page for unknown paths", async () => {
    renderApp("/does-not-exist");

    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeDefined();
    expect(screen.getByRole("link", { name: "Back to home" }).getAttribute("href")).toBe("/");
  });
});
