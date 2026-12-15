import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { currentSession as here } from "../../testing/fake-sessions.js";

function session(id: string, device: string, mobile = false) {
  return { ...here, id, device, mobile, current: false, ipAddress: null };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("active sessions", () => {
  it("shows this device without a sign-out button", async () => {
    installFakeApi();
    renderApp("/settings/account");

    expect(await screen.findByText("This device", {}, slow)).toBeDefined();
    expect(screen.getByText("Active now · 192.0.2.10")).toBeDefined();
    expect(screen.queryByRole("button", { name: /^Sign out Chrome/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Sign out everywhere else" })).toBeNull();
  });

  it("signs out another device", async () => {
    const api = installFakeApi({
      sessions: [here, session("phone", "Safari on iOS", true)],
    });
    renderApp("/settings/account");

    fireEvent.click(await screen.findByRole("button", { name: "Sign out Safari on iOS" }, slow));

    await vi.waitFor(() => {
      expect(screen.queryByText("Safari on iOS")).toBeNull();
    });
    expect(
      api.requests.some((r) => r.method === "DELETE" && r.url === "/api/account/sessions/phone"),
    ).toBe(true);
  });

  it("signs out everywhere else", async () => {
    installFakeApi({
      sessions: [
        here,
        session("phone", "Safari on iOS", true),
        session("laptop", "Firefox on Linux"),
      ],
    });
    renderApp("/settings/account");

    fireEvent.click(await screen.findByRole("button", { name: "Sign out everywhere else" }, slow));

    await vi.waitFor(() => {
      expect(screen.queryByText("Firefox on Linux")).toBeNull();
    });
    expect(screen.queryByText("Safari on iOS")).toBeNull();
  });
});
